// Shadow of the Hawk native Windows host. No third-party Go dependencies.
//go:build windows && amd64

package main

import (
	"bytes"
	"compress/gzip"
	_ "embed"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

//go:embed game.html.gz
var game []byte
var release = "RC37.54"
var title = "Shadow of the Hawk"

const origin = "127.0.0.1:38457"
const page = "http://" + origin + "/game/"

var user = syscall.NewLazyDLL("user32.dll")
var kernel = syscall.NewLazyDLL("kernel32.dll")
var ole = syscall.NewLazyDLL("ole32.dll")
var hwnd, controller, core uintptr
var failure string
var full bool
var oldStyle uintptr
var oldRect rect
var library uintptr
var accelToken int64
var envHandler, ctlHandler, keyHandler handler
var logPath string

type rect struct{ Left, Top, Right, Bottom int32 }
type point struct{ X, Y int32 }
type msg struct {
	Hwnd           uintptr
	Message        uint32
	Wparam, Lparam uintptr
	Time           uint32
	Pt             point
	Private        uint32
}
type wndclass struct {
	Size, Style                                                uint32
	Proc                                                       uintptr
	ClsExtra, WndExtra                                         int32
	Instance, Icon, Cursor, Background, Menu, Class, IconSmall uintptr
}
type monitorInfo struct {
	Size          uint32
	Monitor, Work rect
	Flags         uint32
}
type guid struct {
	A    uint32
	B, C uint16
	D    [8]byte
}
type handler struct {
	Vtbl *[4]uintptr
	IID  guid
}

var iidUnknown = guid{0, 0, 0, [8]byte{0xc0, 0, 0, 0, 0, 0, 0, 0x46}}

func wide(s string) *uint16 { p, _ := syscall.UTF16PtrFromString(s); return p }

//go:uintptrescapes
func call(d *syscall.LazyDLL, name string, a ...uintptr) uintptr {
	r, _, _ := d.NewProc(name).Call(a...)
	return r
}

//go:uintptrescapes
func method(p uintptr, idx int, args ...uintptr) uintptr {
	v := *(*uintptr)(unsafe.Pointer(p))
	fn := *(*uintptr)(unsafe.Pointer(v + uintptr(idx)*unsafe.Sizeof(uintptr(0))))
	a := append([]uintptr{p}, args...)
	r, _, _ := syscall.SyscallN(fn, a...)
	return r
}
func failed(hr uintptr) bool { return int32(hr) < 0 }
func record(s string) {
	if logPath == "" {
		return
	}
	f, e := os.OpenFile(logPath, os.O_APPEND|os.O_CREATE|os.O_WRONLY, 0600)
	if e == nil {
		fmt.Fprintln(f, time.Now().Format(time.RFC3339), s)
		f.Close()
	}
}
func alert(s string) {
	record(s)
	call(user, "MessageBoxW", hwnd, uintptr(unsafe.Pointer(wide(s))), uintptr(unsafe.Pointer(wide(title))), 0x10)
}
func fail(s string) {
	failure = s
	record(s)
	if hwnd != 0 {
		call(user, "PostMessageW", hwnd, 0x8001, 0, 0)
	}
}
func check(hr uintptr, operation string) bool {
	if failed(hr) {
		fail(fmt.Sprintf("%s failed (0x%08X). See desktop.log in the local game folder.", operation, uint32(hr)))
		return false
	}
	return true
}
func qi(this, iid, output uintptr) uintptr {
	if output == 0 {
		return 0x80004003
	}
	out := (*uintptr)(unsafe.Pointer(output))
	*out = 0
	if iid == 0 {
		return 0x80004003
	}
	g := *(*guid)(unsafe.Pointer(iid))
	h := (*handler)(unsafe.Pointer(this))
	if g == iidUnknown || g == h.IID {
		*out = this
		return 0
	}
	return 0x80004002
}

// Callbacks live for the entire process; the runtime can retain them safely.
func ref(this uintptr) uintptr   { return 2 }
func unref(this uintptr) uintptr { return 1 }
func setup(h *handler, id guid, invoke uintptr) {
	h.IID = id
	h.Vtbl = &[4]uintptr{syscall.NewCallback(qi), syscall.NewCallback(ref), syscall.NewCallback(unref), invoke}
}
func fit() {
	if controller == 0 || hwnd == 0 {
		return
	}
	var r rect
	call(user, "GetClientRect", hwnd, uintptr(unsafe.Pointer(&r)))
	method(controller, 6, uintptr(unsafe.Pointer(&r)))
	runtime.KeepAlive(&r)
}
func toggleFull() {
	if !full {
		oldStyle = call(user, "GetWindowLongPtrW", hwnd, 0xfffffff0)
		call(user, "GetWindowRect", hwnd, uintptr(unsafe.Pointer(&oldRect)))
		mon := call(user, "MonitorFromWindow", hwnd, 2)
		mi := monitorInfo{Size: uint32(unsafe.Sizeof(monitorInfo{}))}
		if call(user, "GetMonitorInfoW", mon, uintptr(unsafe.Pointer(&mi))) == 0 {
			return
		}
		call(user, "SetWindowLongPtrW", hwnd, 0xfffffff0, oldStyle&^0x00cf0000)
		r := mi.Monitor
		call(user, "SetWindowPos", hwnd, 0, uintptr(r.Left), uintptr(r.Top), uintptr(r.Right-r.Left), uintptr(r.Bottom-r.Top), 0x64)
		full = true
	} else {
		call(user, "SetWindowLongPtrW", hwnd, 0xfffffff0, oldStyle)
		r := oldRect
		call(user, "SetWindowPos", hwnd, 0, uintptr(r.Left), uintptr(r.Top), uintptr(r.Right-r.Left), uintptr(r.Bottom-r.Top), 0x64)
		full = false
	}
	fit()
}
func onKey(this, sender, args uintptr) uintptr {
	if args == 0 {
		return 0
	}
	var kind, key uint32
	var lp int32
	method(args, 3, uintptr(unsafe.Pointer(&kind)))
	method(args, 4, uintptr(unsafe.Pointer(&key)))
	method(args, 5, uintptr(unsafe.Pointer(&lp)))
	if key == 0x7a {
		method(args, 8, 1)
		if (kind == 0 || kind == 2) && (uint32(lp)&(1<<30) == 0) {
			call(user, "PostMessageW", hwnd, 0x8002, 0, 0)
		}
	}
	return 0
}
func onController(this, hr, result uintptr) uintptr {
	if !check(hr, "Create WebView2 controller") || result == 0 {
		if result == 0 && failure == "" {
			fail("WebView2 controller is missing.")
		}
		return 0
	}
	controller = result
	method(controller, 1)
	if !check(method(controller, 25, uintptr(unsafe.Pointer(&core))), "Get WebView2") || core == 0 {
		if core == 0 && failure == "" {
			fail("WebView2 interface is missing.")
		}
		return 0
	}
	fit()
	method(controller, 4, 1)
	method(controller, 19, uintptr(unsafe.Pointer(&keyHandler)), uintptr(unsafe.Pointer(&accelToken)))
	uri := wide(page)
	check(method(core, 5, uintptr(unsafe.Pointer(uri))), "Load game")
	runtime.KeepAlive(uri)
	call(user, "ShowWindow", hwnd, 5)
	call(user, "UpdateWindow", hwnd)
	method(controller, 12, 0)
	record("Native window created")
	return 0
}
func onEnvironment(this, hr, result uintptr) uintptr {
	if !check(hr, "Initialize WebView2") || result == 0 {
		if result == 0 && failure == "" {
			fail("WebView2 environment is missing.")
		}
		return 0
	}
	check(method(result, 3, hwnd, uintptr(unsafe.Pointer(&ctlHandler))), "Create WebView2 controller")
	return 0
}
func wndProc(w uintptr, m uint32, wp, lp uintptr) uintptr {
	switch m {
	case 5:
		fit()
		return 0
	case 3:
		if controller != 0 {
			method(controller, 23)
		}
		return 0
	case 0x100:
		if wp == 0x7a {
			toggleFull()
			return 0
		}
	case 0x8002:
		toggleFull()
		return 0
	case 0x8001:
		alert(failure)
		call(user, "DestroyWindow", w)
		return 0
	case 0x10:
		call(user, "DestroyWindow", w)
		return 0
	case 2:
		if controller != 0 {
			method(controller, 24)
			if core != 0 {
				method(core, 2)
				core = 0
			}
			method(controller, 2)
			controller = 0
		}
		call(user, "PostQuitMessage", 0)
		return 0
	}
	return call(user, "DefWindowProcW", w, uintptr(m), wp, lp)
}
func versionsLess(a, b string) bool {
	aa, bb := strings.Split(a, "."), strings.Split(b, ".")
	for i := 0; i < len(aa) && i < len(bb); i++ {
		x, _ := strconv.Atoi(aa[i])
		y, _ := strconv.Atoi(bb[i])
		if x != y {
			return x < y
		}
	}
	return len(aa) < len(bb)
}
func loadRuntime(data string) error {
	// Prefer the supported SDK loader if shipped by the developer next to the EXE.
	exe, _ := os.Executable()
	loader := filepath.Join(filepath.Dir(exe), "WebView2Loader.dll")
	if _, err := os.Stat(loader); err == nil {
		h := call(kernel, "LoadLibraryExW", uintptr(unsafe.Pointer(wide(loader))), 0, 8)
		if h != 0 {
			fn := call(kernel, "GetProcAddress", h, uintptr(unsafe.Pointer(&[]byte("CreateCoreWebView2EnvironmentWithOptions\x00")[0])))
			if fn != 0 {
				library = h
				dir := wide(data)
				hr, _, _ := syscall.SyscallN(fn, 0, uintptr(unsafe.Pointer(dir)), 0, uintptr(unsafe.Pointer(&envHandler)))
				runtime.KeepAlive(dir)
				if !failed(hr) {
					return nil
				}
				return fmt.Errorf("WebView2Loader error 0x%08X", uint32(hr))
			}
		}
	}
	// Evergreen runtime ships its own documented environment factory.
	roots := []string{os.Getenv("ProgramFiles(x86)"), os.Getenv("ProgramFiles"), os.Getenv("LOCALAPPDATA")}
	var paths []string
	for _, root := range roots {
		if root == "" {
			continue
		}
		base := filepath.Join(root, "Microsoft", "EdgeWebView", "Application")
		dirs, _ := os.ReadDir(base)
		for _, d := range dirs {
			if !d.IsDir() {
				continue
			}
			ver := filepath.Join(base, d.Name())
			dll := filepath.Join(ver, "EBWebView", "x64", "EmbeddedBrowserWebView.dll")
			if _, e := os.Stat(dll); e != nil {
				continue
			}
			if _, e := os.Stat(filepath.Join(ver, "msedgewebview2.exe")); e != nil {
				continue
			}
			paths = append(paths, dll)
		}
	}
	sort.Slice(paths, func(i, j int) bool {
		return versionsLess(filepath.Base(filepath.Dir(filepath.Dir(filepath.Dir(paths[j])))), filepath.Base(filepath.Dir(filepath.Dir(filepath.Dir(paths[i])))))
	})
	for _, path := range paths {
		h := call(kernel, "LoadLibraryExW", uintptr(unsafe.Pointer(wide(path))), 0, 8)
		if h == 0 {
			continue
		}
		name := []byte("CreateWebViewEnvironmentWithOptionsInternal\x00")
		fn := call(kernel, "GetProcAddress", h, uintptr(unsafe.Pointer(&name[0])))
		if fn == 0 {
			call(kernel, "FreeLibrary", h)
			continue
		}
		library = h
		dir := wide(data)
		hr, _, _ := syscall.SyscallN(fn, 1, 0, uintptr(unsafe.Pointer(dir)), 0, uintptr(unsafe.Pointer(&envHandler)))
		runtime.KeepAlive(dir)
		if failed(hr) {
			return fmt.Errorf("WebView2 environment failed: 0x%08X", uint32(hr))
		}
		record("Runtime: " + path)
		return nil
	}
	return fmt.Errorf("Microsoft Edge WebView2 Runtime x64 was not found. Install the Evergreen Runtime from https://developer.microsoft.com/microsoft-edge/webview2/ and restart the game.")
}
func serve() (net.Listener, error) {
	l, e := net.Listen("tcp4", origin)
	if e != nil {
		return nil, e
	}
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != origin || r.URL.Path != "/game/" || (r.Method != "GET" && r.Method != "HEAD") {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Vary", "Accept-Encoding")
		if strings.Contains(r.Header.Get("Accept-Encoding"), "gzip") {
			w.Header().Set("Content-Encoding", "gzip")
			w.Header().Set("Content-Length", strconv.Itoa(len(game)))
			if r.Method == "GET" {
				w.Write(game)
			}
			return
		}
		zr, err := gzip.NewReader(bytes.NewReader(game))
		if err != nil {
			http.Error(w, "Invalid game payload", 500)
			return
		}
		defer zr.Close()
		if r.Method == "GET" {
			io.Copy(w, zr)
		}
	})
	s := &http.Server{Handler: handler, ReadHeaderTimeout: 5 * time.Second, MaxHeaderBytes: 16384}
	go s.Serve(l)
	return l, nil
}
func main() {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	data := filepath.Join(os.Getenv("LOCALAPPDATA"), "VUPLINE STUDIO", "Shadow of the Hawk")
	if err := os.MkdirAll(data, 0700); err != nil {
		alert(err.Error())
		return
	}
	logPath = filepath.Join(data, "desktop.log")
	title = "Shadow of the Hawk - " + release
	record("Launch " + release)
	l, e := serve()
	if e != nil {
		alert("Cannot start the game. Close another running copy of Shadow of the Hawk (local port 38457 is busy).\n" + e.Error())
		return
	}
	defer l.Close()
	os.Setenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", "--autoplay-policy=no-user-gesture-required")
	call(user, "SetProcessDPIAware")
	hr := call(ole, "CoInitializeEx", 0, 2)
	if failed(hr) {
		alert(fmt.Sprintf("COM initialization failed: 0x%08X", uint32(hr)))
		return
	}
	defer call(ole, "CoUninitialize")
	instance := call(kernel, "GetModuleHandleW", 0)
	className := wide("VuplineShadowDesktopWindow")
	wc := wndclass{Size: uint32(unsafe.Sizeof(wndclass{})), Proc: syscall.NewCallback(wndProc), Instance: instance, Cursor: call(user, "LoadCursorW", 0, 32512), Class: uintptr(unsafe.Pointer(className))}
	// A null class brush is also valid; use the system black brush from GDI.
	wc.Background = call(syscall.NewLazyDLL("gdi32.dll"), "GetStockObject", 4)
	if call(user, "RegisterClassExW", uintptr(unsafe.Pointer(&wc))) == 0 {
		alert("Cannot register the game window.")
		return
	}
	sw, sh := int(call(user, "GetSystemMetrics", 0)), int(call(user, "GetSystemMetrics", 1))
	w, h := 1280, 780
	if sw < 1400 {
		w = sw - 60
	}
	if sh < 900 {
		h = sh - 100
	}
	if w < 640 {
		w = 640
	}
	if h < 400 {
		h = 400
	}
	hwnd = call(user, "CreateWindowExW", 0, uintptr(unsafe.Pointer(className)), uintptr(unsafe.Pointer(wide(title))), 0x00cf0000, uintptr((sw-w)/2), uintptr((sh-h)/2), uintptr(w), uintptr(h), 0, 0, instance, 0)
	runtime.KeepAlive(className)
	if hwnd == 0 {
		alert("Cannot create the game window.")
		return
	}
	call(user, "ShowWindow", hwnd, 5)
	call(user, "UpdateWindow", hwnd)
	setup(&envHandler, guid{0x4e8a3389, 0xc9d8, 0x4bd2, [8]byte{0xb6, 0xb5, 0x12, 0x4f, 0xee, 0x6c, 0xc1, 0x4d}}, syscall.NewCallback(onEnvironment))
	setup(&ctlHandler, guid{0x6c4819f3, 0xc9b7, 0x4260, [8]byte{0x81, 0x27, 0xc9, 0xf5, 0xbd, 0xe7, 0xf6, 0x8c}}, syscall.NewCallback(onController))
	setup(&keyHandler, guid{0xb29c7e28, 0xfa79, 0x41a8, [8]byte{0x8e, 0x44, 0x65, 0x81, 0x1c, 0x76, 0xdc, 0xb2}}, syscall.NewCallback(onKey))
	if e = loadRuntime(filepath.Join(data, "WebView2")); e != nil {
		alert(e.Error())
		return
	}
	var m msg
	for {
		r := int32(call(user, "GetMessageW", uintptr(unsafe.Pointer(&m)), 0, 0, 0))
		if r <= 0 {
			break
		}
		call(user, "TranslateMessage", uintptr(unsafe.Pointer(&m)))
		call(user, "DispatchMessageW", uintptr(unsafe.Pointer(&m)))
	}
	record("Exit")
}

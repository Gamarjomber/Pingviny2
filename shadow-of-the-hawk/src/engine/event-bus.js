var EventBus = class {
    handlers = new Map;
    on(event, handler) {
        let listeners = this.handlers.get(event);
        if (!listeners) {
            listeners = new Set;
            this.handlers.set(event, listeners);
        }
        listeners.add(handler);
        return () => listeners.delete(handler);
    }
    emit(event, payload) {
        this.handlers.get(event)?.forEach(handler => handler(payload));
    }
};

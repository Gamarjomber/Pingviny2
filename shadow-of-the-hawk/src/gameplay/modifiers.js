var Modifiers = class {
    bySource = new Map;
    set(source, modifier, multiplier) {
        let sourceModifiers = this.bySource.get(source);
        sourceModifiers || (sourceModifiers = new Map, this.bySource.set(source, sourceModifiers));
        sourceModifiers.set(modifier, multiplier);
    }
    clear(source) {
        this.bySource.delete(source);
    }
    get(modifier) {
        let product = 1;
        for (let n of this.bySource.values())
            product *= n.get(modifier) ?? 1;
        return product;
    }
};

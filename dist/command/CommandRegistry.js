"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandRegistry = void 0;
class CommandRegistry {
    modules = [];
    register(module) {
        this.modules.push(module);
    }
    list() {
        return [...this.modules];
    }
}
exports.CommandRegistry = CommandRegistry;

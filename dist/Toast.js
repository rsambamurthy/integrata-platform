import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
/** Short messages in the corner after an action ("Saved", or an error). Taken from Quayly. */
import { createContext, useCallback, useContext, useState } from 'react';
const ToastCtx = createContext(() => { });
export function ToastProvider({ children }) {
    const [items, setItems] = useState([]);
    const push = useCallback((text, type = 'ok') => {
        const id = Math.random();
        setItems((x) => [...x, { id, text, type }]);
        setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), type === 'error' ? 7000 : 3500);
    }, []);
    return (_jsxs(ToastCtx.Provider, { value: push, children: [children, _jsx("div", { className: "toasts", role: "status", "aria-live": "polite", children: items.map((t) => _jsx("div", { className: `toast toast-${t.type}`, children: t.text }, t.id)) })] }));
}
/** const toast = useToast(); toast('Saved'); toast(e.message, 'error'); */
export const useToast = () => useContext(ToastCtx);

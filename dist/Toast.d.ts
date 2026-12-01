/** Short messages in the corner after an action ("Saved", or an error). Taken from Quayly. */
import { type ReactNode } from 'react';
export type ToastType = 'ok' | 'success' | 'error';
type Push = (text: ReactNode, type?: ToastType) => void;
export declare function ToastProvider({ children }: {
    children: ReactNode;
}): import("react").JSX.Element;
/** const toast = useToast(); toast('Saved'); toast(e.message, 'error'); */
export declare const useToast: () => Push;
export {};

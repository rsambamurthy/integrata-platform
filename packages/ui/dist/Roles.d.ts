/**
 * The Roles screen pieces every product shares (Integrata Standard 2.6): a role card, the grouped permission picker
 * and the role picker on a user. Lifted from VendorGate (pages/admin/Roles.tsx, Users.tsx) and Quayly (pages/Roles.jsx).
 * The product supplies its catalogue (from the server kit's definePermissions, served by its API) and its own modal
 * and buttons; these pieces only need `@integrata/ui/roles.css`.
 */
export interface PermissionOption {
    code: string;
    label: string;
    requires?: readonly string[];
}
export interface PermissionGroupOption {
    name: string;
    items: readonly PermissionOption[];
}
export interface RoleSummary {
    id: string;
    key?: string;
    name: string;
    description?: string | null;
    permissions: readonly string[];
    users?: number;
    builtIn?: boolean;
    locked?: boolean;
}
/** Ticking adds what a permission needs; unticking also removes what needed it. Result in catalogue order. */
export declare function togglePermission(groups: readonly PermissionGroupOption[], perms: readonly string[], code: string, on: boolean): string[];
/** Grouped checkboxes for a role's permissions. */
export declare function PermissionPicker({ groups, value, onChange, disabled }: {
    groups: readonly PermissionGroupOption[];
    value: readonly string[];
    onChange: (next: string[]) => void;
    disabled?: boolean;
}): import("react").JSX.Element;
/** One role on the Roles screen: name, people holding it, description and its permissions as chips. */
export declare function RoleCard({ role, labelOf, actions, note }: {
    role: RoleSummary;
    labelOf: (code: string) => string;
    actions?: React.ReactNode;
    note?: React.ReactNode;
}): import("react").JSX.Element;
/** The roles a person holds (several allowed): everything any of their roles allows. */
export declare function RolePicker({ roles, value, onChange, disabled }: {
    roles: readonly RoleSummary[];
    value: readonly string[];
    onChange: (next: string[]) => void;
    disabled?: boolean;
}): import("react").JSX.Element;

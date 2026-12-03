import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { PermissionPicker, RoleCard, RolePicker, togglePermission } from '../src/index.js';

const groups = [
  { name: 'Dues', items: [{ code: 'dues.view', label: 'See bills' }, { code: 'dues.manage', label: 'Raise bills', requires: ['dues.view'] }] },
  { name: 'Administration', items: [{ code: 'users.manage', label: 'Users and roles' }] },
];

describe('roles', () => {
  afterEach(cleanup);
  it('ticking adds what a permission needs; unticking removes what needed it', () => {
    expect(togglePermission(groups, [], 'dues.manage', true)).toEqual(['dues.view', 'dues.manage']);
    expect(togglePermission(groups, ['dues.view', 'dues.manage', 'users.manage'], 'dues.view', false)).toEqual(['users.manage']);
  });

  it('the picker shows groups with counts and toggles through togglePermission', () => {
    function Host() { const [v, setV] = useState<string[]>([]); return <><PermissionPicker groups={groups} value={v} onChange={setV} /><output>{v.join(',')}</output></>; }
    render(<Host />);
    fireEvent.click(screen.getByLabelText(/Raise bills/));
    expect(screen.getByRole('status').textContent).toBe('dues.view,dues.manage');
    expect(screen.getByText('2/2')).toBeTruthy();
  });

  it('a role card shows permission labels; the role picker allows several roles', () => {
    render(<RoleCard role={{ id: '1', name: 'Treasurer', permissions: ['dues.view'], users: 2 }} labelOf={(c) => (c === 'dues.view' ? 'See bills' : c)} />);
    expect(screen.getByText('See bills')).toBeTruthy();
    expect(screen.getByText('2 people')).toBeTruthy();
    let picked: string[] = [];
    render(<RolePicker roles={[{ id: 'a', name: 'Resident', permissions: [] }, { id: 'b', name: 'Treasurer', permissions: [] }]} value={['a']} onChange={(v) => { picked = v; }} />);
    fireEvent.click(screen.getByLabelText(/Treasurer/, { selector: 'input' }));
    expect(picked).toEqual(['a', 'b']);
  });
});

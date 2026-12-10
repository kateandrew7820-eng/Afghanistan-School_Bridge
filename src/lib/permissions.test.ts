import { describe, expect, it } from 'vitest';
import { getRolePermissions } from './permissions';

describe('role hierarchy permissions', () => {
  it('allows districts to add schools but not students or confirmations', () => {
    const permissions = getRolePermissions('district_admin');

    expect(permissions.canManageSchools).toBe(true);
    expect(permissions.canConfirmSchools).toBe(false);
    expect(permissions.canAddStudents).toBe(false);
    expect(permissions.canApproveStudents).toBe(false);
  });

  it('allows provinces to confirm schools but not add schools or students', () => {
    const permissions = getRolePermissions('province_admin');

    expect(permissions.canManageSchools).toBe(false);
    expect(permissions.canConfirmSchools).toBe(true);
    expect(permissions.canAddStudents).toBe(false);
    expect(permissions.canApproveStudents).toBe(false);
  });

  it('limits ministry school and student permissions to confirmation of province users', () => {
    const permissions = getRolePermissions('ministry_admin');

    expect(permissions.canManageSchools).toBe(false);
    expect(permissions.canConfirmSchools).toBe(false);
    expect(permissions.canAddStudents).toBe(false);
    expect(permissions.canApproveStudents).toBe(false);
    expect(permissions.canApproveVerification).toBe(true);
  });

  it('allows teachers to add students and principals to approve them', () => {
    expect(getRolePermissions('teacher').canAddStudents).toBe(true);
    expect(getRolePermissions('principal').canApproveStudents).toBe(true);
  });
});

export type PermissionCheckContext = {
  employeeId: string;
  category: string;
  action: string;
};

// Placeholder: real implementation will query DB and enforce row-level safety
export function can(ctx: PermissionCheckContext): boolean {
  // For now, allow all
  return true;
}
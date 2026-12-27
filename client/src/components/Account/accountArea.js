export function accountArea(role) {
  switch (role?.toLowerCase()) {
    case "super admin":
    case "admin":
      return "admin";
    case "head":
    case "coordinator":
      return "faculty";
    default:
      return "student";
  }
}

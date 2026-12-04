import { useOutletContext } from "react-router-dom";

// Child routes of <DashboardLayout> read the current business from here.
export function useBusiness() {
  return useOutletContext();
}

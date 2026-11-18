import { useQuery } from "@tanstack/react-query";
import { fetchCustomersSheet } from "../api";

// The super admin's Customers Google Sheet (connected or not, and its link).
export function useCustomersSheet(enabled = true) {
  return useQuery({ queryKey: ["customers-sheet"], queryFn: fetchCustomersSheet, staleTime: 5 * 60_000, enabled });
}

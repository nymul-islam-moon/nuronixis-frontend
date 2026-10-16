import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { pageMe } from "../api";

export const PAGE_PROFILE_QUERY_KEY = ["page_me"];

// The signed-in page owner's profile (name + Facebook photo). Only runs for a
// page owner. A page connected before photos existed gets its photo fetched by
// the server in the background on the first call, so look again a few times
// (6 s apart) until it shows up instead of waiting for the next login.
export function usePageProfile() {
  const enabled = !!localStorage.getItem("page_token");
  const { data } = useQuery({
    queryKey: PAGE_PROFILE_QUERY_KEY,
    queryFn: pageMe,
    enabled,
    staleTime: 60 * 1000,
    retry: false,
    refetchInterval: (query) => {
      const d = query.state.data;
      return d && d.is_meta_connected && !d.profile_picture_url && query.state.dataUpdateCount < 4 ? 6000 : false;
    },
  });
  useEffect(() => {
    if (data?.page_name) localStorage.setItem("page_name", data.page_name);
  }, [data?.page_name]);
  return {
    name: data?.page_name || null,
    pictureUrl: data?.profile_picture_url || null,
  };
}

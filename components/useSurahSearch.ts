"use client";
import { useMemo } from "react";
import useSWR from "swr";
import { loadPronunciationIndex, searchSurahs } from "@/lib/surah-search";

export function useSurahSearch(query: string, enabled = true) {
  const latinQuery = /^[\p{Script=Latin}\p{Mark}\p{Punctuation}\sʿʾ]+$/u.test(query) &&
    (query.match(/\p{Script=Latin}/gu)?.length ?? 0) >= 3;
  const { data } = useSWR(enabled && latinQuery ? "ayah-pronunciation-index" : null, loadPronunciationIndex, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
  });
  return useMemo(
    () => enabled ? searchSurahs(query, latinQuery ? data : undefined) : [],
    [query, data, latinQuery, enabled],
  );
}

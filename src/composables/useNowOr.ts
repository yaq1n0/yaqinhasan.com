import { onMounted, ref } from "vue";
import { nowOr } from "@/site/models";

/**
 * nowOr() again, on the reader's clock. The models already apply it at build time, so for a current build this
 * changes nothing; it catches a build from before the current role ended. Applied after mount, so hydration
 * matches the prerendered HTML.
 */
export function useNowOr(): (period: string) => string {
  const now = ref<number | null>(null);
  onMounted(() => (now.value = Date.now()));
  return (period) => (now.value === null ? period : nowOr(period, now.value));
}

"use client";
import { useRouter } from "next/navigation";

const useGoBack = () => {
  const router = useRouter();

  const goBack = () => {
    // guard for SSR safety
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back(); // go to previous route if history exists
    } else {
      router.push("/"); // fallback to home
    }
  };

  return goBack;
};

export default useGoBack;

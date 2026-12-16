"use client";
import dynamic from "next/dynamic";
export default dynamic(() => import("./Explorer"), {
  ssr: false,
  loading: () => <p className="p-6">Loading Bangalore map…</p>,
});

/** 서버 주소(예: http://localhost:4000/api). 비어 있으면 목업 모드다. */
export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? ""
).replace(/\/+$/, "");

export const isApiEnabled = API_BASE_URL !== "";

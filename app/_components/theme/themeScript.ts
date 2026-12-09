export const THEME_STORAGE_KEY = "theme";

/** <head>에서 첫 페인트 전에 실행되어 저장된 테마 또는 시스템 설정을 적용한다. */
export const themeScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

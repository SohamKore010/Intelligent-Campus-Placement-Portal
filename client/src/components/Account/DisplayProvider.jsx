import "./account.css";
import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { DisplayContext } from "./displayContext";

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}

export default function DisplayProvider({ userId, children }) {
  const key = userId ? "placement.display." + userId : null;
  const [saved, setSaved] = useState(null);
  const [storageError, setStorageError] = useState(false);
  const options = key && saved?.key === key ? saved.options : key ? read(key) : {};
  const large = options.large === true;
  const reduced = options.reduced === true;

  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle("account-large-text", large);
    html.classList.toggle("account-reduce-motion", reduced);
    return () => html.classList.remove("account-large-text", "account-reduce-motion");
  }, [large, reduced]);

  function change(next) {
    const updated = { large, reduced, ...next };
    setSaved({ key, options: updated });
    try {
      localStorage.setItem(key, JSON.stringify(updated));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  return (
    <DisplayContext.Provider value={{ large, reduced, change, storageError }}>
      <MotionConfig reducedMotion={reduced ? "always" : "user"}>{children}</MotionConfig>
    </DisplayContext.Provider>
  );
}

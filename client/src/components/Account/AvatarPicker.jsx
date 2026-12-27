import { useRef, useState } from "react";
import { Camera, Check, RotateCcw, Shuffle, X } from "lucide-react";
import { AccountAvatar } from "../Portal/Identity";

const choices = Array.from({ length: 74 }, (_, id) => id);

export default function AvatarPicker({ user, onSave }) {
  const dialog = useRef(null);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = user.avatarId ?? null;

  function choose(id) {
    setSelected(id);
    setError("");
  }

  function reveal(id) {
    choose(id);
    const item = dialog.current.querySelector('[value="' + (id ?? 0) + '"]');
    item?.parentElement.scrollIntoView({ block: "nearest" });
  }

  function open() {
    dialog.current.showModal();
    reveal(current);
  }

  function shuffle() {
    const others = choices.filter(id => id !== selected && id !== current);
    reveal(others[Math.floor(Math.random() * others.length)]);
  }

  async function save() {
    setBusy(true);
    setError("");
    try {
      await onSave(selected);
      dialog.current?.close();
    } catch (failure) {
      setError(failure.status === 401 ? "Sign in again to save your avatar." :
        "Could not save your avatar. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="avatar-trigger" onClick={open} aria-haspopup="dialog">
        <Camera size={17} /> Change avatar
      </button>
      <dialog ref={dialog} className="avatar-picker" aria-labelledby="avatar-title"
        onCancel={event => { if (busy) event.preventDefault(); }}>
        <div className="avatar-preview">
          <AccountAvatar user={{ ...user, avatarId: selected }} size={74} />
          <div>
            <h2 id="avatar-title">Choose your avatar</h2>
            <p aria-live="polite">{selected === null
              ? user.photograph ? "Profile photo" : "Default avatar"
              : "Avatar " + (selected + 1) + " of " + choices.length}</p>
          </div>
          <button type="button" disabled={busy} aria-label="Close avatar picker" onClick={() => dialog.current.close()}>
            <X size={21} />
          </button>
        </div>
        <div className="avatar-tools">
          <button type="button" disabled={busy} onClick={shuffle}><Shuffle size={16} /> Surprise me</button>
          <button type="button" disabled={busy || selected === null} onClick={() => choose(null)}>
            <RotateCcw size={16} /> {user.photograph ? "Use photo" : "Use default"}
          </button>
        </div>
        <div className="avatar-gallery" role="radiogroup" aria-label="Avatar gallery">
          {choices.map(id => (
            <label key={id} className="avatar-option">
              <input type="radio" name="avatar" value={id} aria-label={"Avatar " + (id + 1)}
                checked={selected === id} disabled={busy} onChange={() => choose(id)} />
              <AccountAvatar user={{ role: user.role, avatarId: id }} size={54} />
              {selected === id && <span className="avatar-check"><Check size={13} strokeWidth={3} /></span>}
            </label>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="account-actions">
          <button type="button" disabled={busy} onClick={() => dialog.current.close()}>Cancel</button>
          <button type="button" className="account-action" disabled={busy || selected === current} onClick={save}>
            {busy ? "Saving…" : "Save avatar"}
          </button>
        </div>
      </dialog>
    </>
  );
}

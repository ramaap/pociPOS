import React from "react";

interface Props {
  value: string;
  onChange: (v: string) => void;
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"];

// Tanpa <input>: keyboard Android tidak boleh muncul di tablet kasir.
const OrderIdKeypad = React.memo(function OrderIdKeypad({ value, onChange }: Props) {
  const press = (k: string) => {
    if (k === "C") onChange("");
    else if (k === "⌫") onChange(value.slice(0, -1));
    else if (value.length < 6) onChange(value + k);
  };
  return (
    <div>
      <div className="text-center font-mono font-black text-4xl tracking-widest py-4 rounded-2xl bg-slate-100 text-slate-900 min-h-[4.5rem]" aria-live="polite">
        {value || <span className="text-slate-300">------</span>}
      </div>
      <div className="grid grid-cols-3 gap-2 mt-3">
        {KEYS.map((k) => (
          <button key={k} type="button" onClick={() => press(k)} className="py-4 rounded-xl bg-white border border-slate-200 font-black text-2xl text-slate-900 active:bg-slate-100 cursor-pointer">
            {k}
          </button>
        ))}
      </div>
    </div>
  );
});

export default OrderIdKeypad;

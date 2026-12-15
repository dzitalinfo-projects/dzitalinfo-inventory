import React, {useState} from "react";

export default function AddItemModal({isOpen, onClose, onAdd, editItem}) {
  const [form, setForm] = useState(editItem || {name:"", hsn:"", batch:"", expiry:"", mrp:0, unitPrice:0, quantity:1, tax:0});
  React.useEffect(()=> setForm(editItem || {name:"", hsn:"", batch:"", expiry:"", mrp:0, unitPrice:0, quantity:1, tax:0}), [editItem]);

  if(!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-[#071018] w-full max-w-2xl p-6 rounded-md border border-slate-800">
        <h3 className="text-lg font-semibold mb-4">{editItem ? "Edit Item" : "Add Item"}</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input value={form.name} onChange={e=>setForm({...form, name:e.target.value})} placeholder="Item name" className="bg-[#0b1216] border border-slate-700 rounded-md px-3 py-2"/>
          <input value={form.hsn} onChange={e=>setForm({...form, hsn:e.target.value})} placeholder="HSN" className="bg-[#0b1216] border border-slate-700 rounded-md px-3 py-2"/>
          <input value={form.batch} onChange={e=>setForm({...form, batch:e.target.value})} placeholder="Batch" className="bg-[#0b1216] border border-slate-700 rounded-md px-3 py-2"/>
          <input value={form.expiry} onChange={e=>setForm({...form, expiry:e.target.value})} placeholder="Expiry" className="bg-[#0b1216] border border-slate-700 rounded-md px-3 py-2"/>
          <input type="number" value={form.unitPrice} onChange={e=>setForm({...form, unitPrice: Number(e.target.value)})} placeholder="Unit Price" className="bg-[#0b1216] border border-slate-700 rounded-md px-3 py-2"/>
          <input type="number" value={form.quantity} onChange={e=>setForm({...form, quantity: Number(e.target.value)})} placeholder="Quantity" className="bg-[#0b1216] border border-slate-700 rounded-md px-3 py-2"/>
          <input type="number" value={form.tax} onChange={e=>setForm({...form, tax: Number(e.target.value)})} placeholder="Tax" className="bg-[#0b1216] border border-slate-700 rounded-md px-3 py-2"/>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-md border border-slate-700">Cancel</button>
          <button onClick={()=>{
            const subtotal = (form.unitPrice || 0) * (form.quantity || 0);
            onAdd({...form, subtotal, name: form.name});
          }} className="px-4 py-2 rounded-md bg-blue-600 text-white">Save</button>
        </div>
      </div>
    </div>
  );
}

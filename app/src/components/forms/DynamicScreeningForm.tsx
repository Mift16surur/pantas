'use client';

import type { ScreeningFormItem } from '@/types';
import { Input, Label, Select, Textarea } from '@/components/ui/input';

interface DynamicScreeningFormProps {
  items: ScreeningFormItem[];
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
}

export function DynamicScreeningForm({ items, values, onChange }: DynamicScreeningFormProps) {
  const activeItems = items.filter((i) => i.isActive).sort((a, b) => a.orderIndex - b.orderIndex);

  if (activeItems.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-teal-200 p-4 text-center text-sm text-slate-500">
        Belum ada item pemeriksaan dinamis untuk jenjang sekolah ini. Atur di menu Master Aturan.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {activeItems.map((item) => {
        const val = values[item.fieldKey] ?? '';
        const options = Array.isArray(item.optionsJson) ? item.optionsJson : [];

        return (
          <div
            key={item.id}
            className={item.inputType === 'TEXTAREA' ? 'md:col-span-2' : undefined}
          >
            <Label htmlFor={`dyn-${item.fieldKey}`}>
              {item.fieldName}
              {item.unit ? <span className="ml-1 font-normal text-slate-400">({item.unit})</span> : null}
              {item.isRequired ? <span className="ml-1 text-rose-500">*</span> : null}
            </Label>

            {item.inputType === 'NUMBER' && (
              <Input
                id={`dyn-${item.fieldKey}`}
                type="number"
                step="0.1"
                required={item.isRequired}
                value={String(val)}
                onChange={(e) =>
                  onChange(item.fieldKey, e.target.value === '' ? '' : Number(e.target.value))
                }
                placeholder={`Masukkan ${item.fieldName.toLowerCase()}`}
              />
            )}

            {item.inputType === 'TEXT' && (
              <Input
                id={`dyn-${item.fieldKey}`}
                type="text"
                required={item.isRequired}
                value={String(val)}
                onChange={(e) => onChange(item.fieldKey, e.target.value)}
                placeholder={
                  item.fieldKey === 'tensi'
                    ? 'Contoh: 110/70'
                    : `Masukkan ${item.fieldName.toLowerCase()}`
                }
              />
            )}

            {item.inputType === 'TEXTAREA' && (
              <Textarea
                id={`dyn-${item.fieldKey}`}
                required={item.isRequired}
                value={String(val)}
                onChange={(e) => onChange(item.fieldKey, e.target.value)}
                placeholder={`Tulis ${item.fieldName.toLowerCase()}...`}
              />
            )}

            {item.inputType === 'SELECT' && (
              <Select
                id={`dyn-${item.fieldKey}`}
                required={item.isRequired}
                value={String(val)}
                onChange={(e) => onChange(item.fieldKey, e.target.value)}
              >
                <option value="">-- Pilih {item.fieldName} --</option>
                {options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
            )}

            {item.inputType === 'BOOLEAN' && (
              <label className="mt-1 flex items-center gap-2.5 rounded-xl border border-teal-200/80 bg-white px-3.5 py-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={Boolean(val)}
                  onChange={(e) => onChange(item.fieldKey, e.target.checked)}
                  className="h-4 w-4 rounded accent-teal-600"
                />
                <span>Ya / Ditemukan</span>
              </label>
            )}
          </div>
        );
      })}
    </div>
  );
}

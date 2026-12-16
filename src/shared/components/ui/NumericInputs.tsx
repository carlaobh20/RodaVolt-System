import { useState, type FocusEvent, type KeyboardEvent } from 'react';
import { Input } from './input';
import { formatarMoedaInput } from '@/shared/lib/moedaInput';

/**
 * Converte texto digitado livremente em reais (suporta 125000, 125.000, 125.000,50, 1250,5 e 1250.50).
 * Nunca desloca dígitos para centavos ("maquininha") e aceita vazio -> 0.
 */
function parseBrCurrency(raw: string): number {
  const cleaned = raw.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return 0;

  if (cleaned.includes(',')) {
    const semMilhar = cleaned.replace(/\./g, '');
    const parts = semMilhar.split(',');
    const inteiro = parts.slice(0, -1).join('') || '0';
    const decimal = parts[parts.length - 1] ?? '';
    const num = Number(`${inteiro}.${decimal}`);
    return Number.isFinite(num) ? Math.round(num * 100) / 100 : 0;
  }

  const dotParts = cleaned.split('.');
  if (dotParts.length > 2 || (dotParts.length === 2 && dotParts[1].length === 3)) {
    const num = Number(cleaned.replace(/\./g, ''));
    return Number.isFinite(num) ? Math.round(num * 100) / 100 : 0;
  }

  const num = Number(cleaned);
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : 0;
}

/**
 * Converte texto decimal ou inteiro livre (aceita vírgula ou ponto).
 * Retorna `null` quando vazio ou incompleto (ex.: "-" ou ",").
 */
function parseBrDecimal(raw: string, allowNegative = false): number | null {
  let cleaned = raw.replace(allowNegative ? /[^\d.,-]/g : /[^\d.,]/g, '').trim();
  if (!cleaned || cleaned === '-' || cleaned === ',' || cleaned === '.' || cleaned === '-,' || cleaned === '-.') {
    return null;
  }

  const neg = allowNegative && cleaned.startsWith('-');
  cleaned = cleaned.replace(/-/g, '');
  if (!cleaned) return null;

  if (cleaned.includes(',')) {
    const semMilhar = cleaned.replace(/\./g, '');
    const parts = semMilhar.split(',');
    const inteiro = parts.slice(0, -1).join('') || '0';
    const decimal = parts[parts.length - 1] ?? '';
    const num = Number(`${neg ? '-' : ''}${inteiro}.${decimal}`);
    return Number.isFinite(num) ? num : null;
  }

  const num = Number(`${neg ? '-' : ''}${cleaned}`);
  return Number.isFinite(num) ? num : null;
}

function clampOptional(v: number, min?: number, max?: number): number {
  let out = v;
  if (min !== undefined && out < min) out = min;
  if (max !== undefined && out > max) out = max;
  return out;
}

function formatNumberDisplay(value: number, integer?: boolean): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (integer) return String(Math.round(safe));
  return String(safe).replace('.', ',');
}

export type CurrencyInputProps = {
  id?: string;
  value: number;
  onChange: (v: number) => void;
  /** Chamado no blur/Enter com o valor final (útil quando a edição intermediária não deve esmagar campos dependentes). */
  onCommit?: (v: number) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  className?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  disabled?: boolean;
  'aria-label'?: string;
};

/**
 * Campo de moeda livre: mostra `125.000,00` quando fora de foco, mas ao focar permite apagar tudo
 * (campo vazio real), digitar `125000` diretamente sem pular cursor nem deslocar centavos, e
 * formata novamente ao sair do campo ou apertar Enter.
 */
export function CurrencyInput({
  id,
  value,
  onChange,
  onCommit,
  onFocus,
  onBlur,
  className,
  placeholder = '0,00',
  min = 0,
  max,
  disabled,
  'aria-label': ariaLabel,
}: CurrencyInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState('');

  const safeValue = Number.isFinite(value) ? value : 0;
  const displayValue = focused ? draft : formatarMoedaInput(safeValue);

  function handleFocus(e: FocusEvent<HTMLInputElement>) {
    const initialDraft =
      safeValue === 0
        ? ''
        : Number.isInteger(safeValue)
          ? String(safeValue)
          : safeValue.toFixed(2).replace('.', ',');
    setDraft(initialDraft);
    setFocused(true);
    onFocus?.();
    const el = e.currentTarget;
    requestAnimationFrame(() => {
      if (document.activeElement === el) el.select();
    });
  }

  function handleBlur() {
    const parsed = clampOptional(parseBrCurrency(draft), min, max);
    setFocused(false);
    if (onCommit) {
      onCommit(parsed);
    } else {
      onChange(parsed);
    }
    onBlur?.();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    }
  }

  return (
    <Input
      id={id}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      disabled={disabled}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={className}
      value={displayValue}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      onChange={(e) => {
        const cleaned = e.target.value.replace(/[^\d.,]/g, '');
        setDraft(cleaned);
        const parsed = parseBrCurrency(cleaned);
        onChange(parsed);
      }}
    />
  );
}

export type NumberInputProps = {
  id?: string;
  value: number;
  onChange: (v: number) => void;
  integer?: boolean;
  min?: number;
  max?: number;
  className?: string;
  placeholder?: string;
  disabled?: boolean;
  'aria-label'?: string;
};

/**
 * Campo numérico/decimal livre: permite apagar completamente, digitar vírgula ou ponto (`1,65`)
 * sem voltar para `0` no meio da digitação e sem risco do scroll do mouse alterar valores.
 */
export function NumberInput({
  id,
  value,
  onChange,
  integer = false,
  min,
  max,
  className,
  placeholder = '0',
  disabled,
  'aria-label': ariaLabel,
}: NumberInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState('');

  const safeValue = Number.isFinite(value) ? value : 0;
  const allowNegative = min !== undefined && min < 0;
  const displayValue = focused ? draft : formatNumberDisplay(safeValue, integer);

  function handleFocus(e: FocusEvent<HTMLInputElement>) {
    const initialDraft = safeValue === 0 && (min ?? 0) >= 0 ? '' : formatNumberDisplay(safeValue, integer);
    setDraft(initialDraft);
    setFocused(true);
    const el = e.currentTarget;
    requestAnimationFrame(() => {
      if (document.activeElement === el) el.select();
    });
  }

  function handleBlur() {
    const parsed = parseBrDecimal(draft, allowNegative);
    const rawFinal = parsed === null ? Math.max(0, min ?? 0) : integer ? Math.round(parsed) : parsed;
    const finalValue = clampOptional(rawFinal, min, max);
    setFocused(false);
    onChange(finalValue);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    }
  }

  return (
    <Input
      id={id}
      type="text"
      inputMode={integer ? 'numeric' : 'decimal'}
      autoComplete="off"
      disabled={disabled}
      placeholder={placeholder}
      aria-label={ariaLabel}
      className={className}
      value={displayValue}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      onChange={(e) => {
        const regex = integer
          ? allowNegative
            ? /[^\d-]/g
            : /\D/g
          : allowNegative
            ? /[^\d.,-]/g
            : /[^\d.,]/g;
        const cleaned = e.target.value.replace(regex, '');
        setDraft(cleaned);

        const parsed = parseBrDecimal(cleaned, allowNegative);
        if (parsed !== null) {
          const val = integer ? Math.round(parsed) : parsed;
          if ((min === undefined || val >= min) && (max === undefined || val <= max)) {
            onChange(val);
          }
        } else if ((min ?? 0) <= 0) {
          onChange(0);
        }
      }}
    />
  );
}

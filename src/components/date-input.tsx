
'use client';

import React, { useState, useRef, useEffect, forwardRef } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { format, isValid, parse } from 'date-fns';

interface DateInputProps {
  value?: string;
  onChange?: (date: string) => void;
  disabled?: boolean;
}

export const DateInput = forwardRef<HTMLDivElement, DateInputProps>(
  ({ value, onChange, disabled }, ref) => {
    const [day, setDay] = useState('');
    const [month, setMonth] = useState('');
    const [year, setYear] = useState('');
    const [error, setError] = useState<string | null>(null);

    const dayRef = useRef<HTMLInputElement>(null);
    const monthRef = useRef<HTMLInputElement>(null);
    const yearRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
      if (value && isValid(new Date(value))) {
        const date = new Date(value);
        setDay(format(date, 'dd'));
        setMonth(format(date, 'MM'));
        setYear(format(date, 'yyyy'));
        setError(null);
      } else if (!value) {
        setDay('');
        setMonth('');
        setYear('');
        setError(null);
      }
    }, [value]);

    const handleDateChange = (newDay: string, newMonth: string, newYear: string) => {
      setDay(newDay);
      setMonth(newMonth);
      setYear(newYear);
      setError(null);

      if (newDay.length === 2 && newMonth.length === 2 && newYear.length === 4) {
        const dateStr = `${newYear}-${newMonth}-${newDay}`;
        const parsedDate = parse(dateStr, 'yyyy-MM-dd', new Date());

        if (isValid(parsedDate)) {
          onChange?.(parsedDate.toISOString());
        } else {
          setError('Invalid date');
        }
      } else if (!newDay && !newMonth && !newYear) {
        onChange?.('');
      }
    };
    
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, part: 'day' | 'month' | 'year') => {
        if (e.key === 'Backspace') {
            switch (part) {
                case 'year':
                    if (year === '') monthRef.current?.focus();
                    break;
                case 'month':
                    if (month === '') dayRef.current?.focus();
                    break;
                default:
                    break;
            }
        }
    };

    return (
      <div className="flex flex-col">
        <div ref={ref} className={cn('flex items-center gap-1 p-1 border rounded-md', error ? 'border-destructive' : 'border-input')}>
            <Input
                ref={dayRef}
                type="text"
                maxLength={2}
                placeholder="DD"
                className="w-10 text-center border-none focus-visible:ring-0"
                value={day}
                onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, '');
                    if (parseInt(val) > 31) return;
                    handleDateChange(val, month, year);
                    if (val.length === 2) monthRef.current?.focus();
                }}
                onKeyDown={(e) => handleKeyDown(e, 'day')}
                disabled={disabled}
            />
            <span>/</span>
            <Input
                ref={monthRef}
                type="text"
                maxLength={2}
                placeholder="MM"
                className="w-10 text-center border-none focus-visible:ring-0"
                value={month}
                onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, '');
                    if (parseInt(val) > 12) return;
                    handleDateChange(day, val, year);
                    if (val.length === 2) yearRef.current?.focus();
                }}
                onKeyDown={(e) => handleKeyDown(e, 'month')}
                disabled={disabled}
            />
            <span>/</span>
            <Input
                ref={yearRef}
                type="text"
                maxLength={4}
                placeholder="YYYY"
                className="w-16 text-center border-none focus-visible:ring-0"
                value={year}
                onChange={(e) => {
                    const val = e.target.value.replace(/[^0-9]/g, '');
                     if (val.length === 4 && (parseInt(val) < 1920 || parseInt(val) > 2050)) return;
                    handleDateChange(day, month, val);
                }}
                onKeyDown={(e) => handleKeyDown(e, 'year')}
                disabled={disabled}
            />
        </div>
         {error && <p className="text-xs text-destructive mt-1">{error}</p>}
      </div>
    );
  }
);

DateInput.displayName = 'DateInput';

"use client";

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import type { FilariaNightBloodSlideCollection } from '@/lib/types';
import { format, parseISO } from 'date-fns';

interface FilariaFormProps {
  onSave: (data: Omit<FilariaNightBloodSlideCollection, 'id' | 'year' | 'month' | 'srNo' | 'aamCentreId' | 'aamCentreName'>) => void;
  onCancel: () => void;
  collectionToEdit?: FilariaNightBloodSlideCollection | null;
  faliyas?: string[];
}

export default function FilariaNightBloodSlideCollectionForm({
  onSave,
  onCancel,
  collectionToEdit,
  faliyas = [],
}: FilariaFormProps) {
  const { toast } = useToast();

  const [date, setDate] = useState<string>(
    collectionToEdit?.date ? format(parseISO(collectionToEdit.date), 'yyyy-MM-dd') : format(new Date(), 'yyyy-MM-dd')
  );
  const [placeConduct, setPlaceConduct] = useState(collectionToEdit?.placeConduct || '');
  const [faliyaName, setFaliyaName] = useState(collectionToEdit?.faliyaName || '');
  const [startTime, setStartTime] = useState(collectionToEdit?.startTime || '20:30');
  const [endTime, setEndTime] = useState(collectionToEdit?.endTime || '00:00');
  const [populationCovered, setPopulationCovered] = useState<number | string>(collectionToEdit?.populationCovered ?? '');
  const [housesVisited, setHousesVisited] = useState<number | string>(collectionToEdit?.housesVisited ?? '');
  const [localSlides, setLocalSlides] = useState<number | string>(collectionToEdit?.localSlides ?? 0);
  const [migrantSlides, setMigrantSlides] = useState<number | string>(collectionToEdit?.migrantSlides ?? 0);
  const [positiveSlides, setPositiveSlides] = useState<number | string>(collectionToEdit?.positiveSlides ?? 0);
  const [remarks, setRemarks] = useState(collectionToEdit?.remarks || '');

  const totalSlides = (Number(localSlides) || 0) + (Number(migrantSlides) || 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!date) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Please select a date for the slide collection drive.',
      });
      return;
    }

    if (!placeConduct && !faliyaName) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Please enter location / place of conduct or select a faliya.',
      });
      return;
    }

    const addressParts = [];
    if (placeConduct) addressParts.push(placeConduct);
    if (faliyaName) addressParts.push(faliyaName);
    const generatedAddress = addressParts.join(', ');

    onSave({
      date: new Date(date).toISOString(),
      placeConduct: placeConduct || faliyaName,
      faliyaName: faliyaName || undefined,
      generatedAddress: generatedAddress || placeConduct,
      startTime,
      endTime,
      populationCovered: populationCovered !== '' ? Number(populationCovered) : undefined,
      housesVisited: housesVisited !== '' ? Number(housesVisited) : undefined,
      localSlides: Number(localSlides) || 0,
      migrantSlides: Number(migrantSlides) || 0,
      totalSlides,
      positiveSlides: Number(positiveSlides) || 0,
      remarks: remarks || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[80vh] overflow-y-auto px-1 py-2">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Date *</Label>
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="h-10"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Faliya / Area</Label>
          {faliyas && faliyas.length > 0 ? (
            <Select value={faliyaName} onValueChange={setFaliyaName}>
              <SelectTrigger className="h-10">
                <SelectValue placeholder="Select Faliya" />
              </SelectTrigger>
              <SelectContent>
                {faliyas.map((f) => (
                  <SelectItem key={f} value={f}>
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input
              value={faliyaName}
              onChange={(e) => setFaliyaName(e.target.value)}
              placeholder="Enter Faliya"
              className="h-10"
            />
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-semibold">Place of Conduct *</Label>
        <Input
          value={placeConduct}
          onChange={(e) => setPlaceConduct(e.target.value)}
          placeholder="e.g. Near Anganwadi / Primary School"
          className="h-10"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Start Time</Label>
          <Input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="h-10"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">End Time</Label>
          <Input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="h-10"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Population Covered</Label>
          <Input
            type="number"
            min="0"
            value={populationCovered}
            onChange={(e) => setPopulationCovered(e.target.value)}
            placeholder="0"
            className="h-10"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold">Houses Visited</Label>
          <Input
            type="number"
            min="0"
            value={housesVisited}
            onChange={(e) => setHousesVisited(e.target.value)}
            placeholder="0"
            className="h-10"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 bg-muted/40 rounded-xl border">
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold">Local Slides</Label>
          <Input
            type="number"
            min="0"
            value={localSlides}
            onChange={(e) => setLocalSlides(e.target.value)}
            className="h-9 bg-background"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold">Migrant Slides</Label>
          <Input
            type="number"
            min="0"
            value={migrantSlides}
            onChange={(e) => setMigrantSlides(e.target.value)}
            className="h-9 bg-background"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold text-primary">Total Slides</Label>
          <Input
            type="number"
            readOnly
            value={totalSlides}
            className="h-9 bg-primary/10 font-bold text-primary"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold text-destructive">Positive Slides</Label>
          <Input
            type="number"
            min="0"
            value={positiveSlides}
            onChange={(e) => setPositiveSlides(e.target.value)}
            className="h-9 bg-destructive/10 text-destructive font-bold"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-semibold">Remarks</Label>
        <Textarea
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Optional notes or remarks..."
          rows={3}
        />
      </div>

      <div className="flex justify-end gap-2 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          Save Collection Drive
        </Button>
      </div>
    </form>
  );
}

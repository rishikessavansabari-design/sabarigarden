import { useRef, useState } from 'react';
import { Eye, EyeOff, ImagePlus, Trash2, ExternalLink } from 'lucide-react';
import type { SketchReference } from '../../types/plot';

interface SketchUploaderProps {
  sketch: SketchReference | null;
  onChange: (next: SketchReference | null) => void;
  onViewOnMasterplan: () => void;
}

const MAX_DIMENSION_PX = 1400;

function resizeImageToDataUrl(file: File): Promise<{ dataUrl: string; aspect: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
      img.onload = () => {
        const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        resolve({ dataUrl, aspect: targetW / targetH });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function SketchUploader({
  sketch,
  onChange,
  onViewOnMasterplan,
}: SketchUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setUploadError('Please upload a PNG, JPG, or WebP diagram of your plot layout.');
      return;
    }
    setLoading(true);
    try {
      const { dataUrl, aspect } = await resizeImageToDataUrl(file);
      const baseWidthFt = 420;
      const baseLengthFt = Math.max(80, Math.round(baseWidthFt / Math.max(0.25, aspect)));
      onChange({
        fileName: file.name.slice(0, 80),
        dataUrl,
        visible: true,
        opacity: 0.55,
        widthFt: baseWidthFt,
        lengthFt: baseLengthFt,
        offsetXFt: 0,
        offsetZFt: 25,
        rotationDeg: 0,
      });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to process sketch image.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-lg border border-[#D8D3C9] bg-[#FAF9F6] p-4 sm:p-6">
      <div className="flex flex-col gap-3 border-b border-[#E6E2D9] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#181A1F]">
            Masterplan Sketch Underlay
          </h2>
          <p className="mt-0.5 text-xs text-[#575B64]">
            Upload a diagram or hand-drawn sketch of your plots and roads. It overlays directly onto the 3D ground plane in this browser so you can align plot coordinates and road measurements accurately.
          </p>
        </div>
        {sketch && (
          <button
            type="button"
            onClick={onViewOnMasterplan}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#1B4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143426]"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span>View on 3D Masterplan</span>
          </button>
        )}
      </div>

      {uploadError && (
        <div role="alert" className="mt-4 rounded-md border border-[#E5B8B5] bg-[#FDF3F2] px-4 py-2.5 text-xs text-[#8C2620]">
          {uploadError}
        </div>
      )}

      {!sketch ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#CFCAC0] bg-white px-6 py-14 text-center">
          <ImagePlus className="h-9 w-9 text-[#1B4332]" aria-hidden="true" />
          <h3 className="mt-3 text-sm font-semibold text-[#181A1F]">
            Upload Your Plot Layout Diagram
          </h3>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-[#575B64]">
            Supports PNG, JPG, or WebP sketches. The image is resized locally and saved only in your browser&apos;s storage for fast tracing without consuming cloud database quota.
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={() => inputRef.current?.click()}
            className="mt-5 rounded-md bg-[#1B4332] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#143426] disabled:opacity-60"
          >
            {loading ? 'Processing Diagram…' : 'Choose Sketch Image'}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              void handleFile(f);
            }}
          />
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Preview thumbnail */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-lg border border-[#D4CFC5] bg-white">
              <img
                src={sketch.dataUrl}
                alt={`Uploaded plot reference sketch ${sketch.fileName}`}
                className="aspect-[4/3] w-full object-contain bg-[#F4F2EE]"
              />
              <div className="flex items-center justify-between border-t border-[#E6E2D9] px-3.5 py-2.5 text-xs">
                <span className="truncate font-medium text-[#181A1F]">{sketch.fileName}</span>
                <div className="ml-2 flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="rounded border border-[#D4CFC5] bg-white px-2.5 py-1 text-[11px] font-medium hover:bg-[#EFECE6]"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange(null)}
                    aria-label="Remove reference sketch"
                    className="rounded border border-[#D4CFC5] bg-white p-1 text-[#666B73] hover:border-[#C97B76] hover:text-[#A3302A]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                void handleFile(f);
              }}
            />
          </div>

          {/* Calibration sliders */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-col gap-3 rounded-md border border-[#E4E0D7] bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold text-[#181A1F]">Show Underlay on 3D Ground Plane</p>
                <p className="text-[11px] text-[#575B64]">
                  Turn off when presenting the finished masterplan to visitors.
                </p>
              </div>
              <button
                type="button"
                aria-pressed={sketch.visible}
                onClick={() => onChange({ ...sketch, visible: !sketch.visible })}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium ${
                  sketch.visible
                    ? 'bg-[#1B4332] text-white'
                    : 'border border-[#D4CFC5] bg-white text-[#373B42]'
                }`}
              >
                {sketch.visible ? (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Visible</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hidden</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 rounded-md border border-[#E4E0D7] bg-white p-4 sm:grid-cols-2">
              <label className="block text-xs">
                <div className="flex justify-between font-medium text-[#373B42]">
                  <span>Opacity</span>
                  <span className="font-mono tabular-nums">{Math.round(sketch.opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={sketch.opacity}
                  onChange={(e) => onChange({ ...sketch, opacity: Number(e.target.value) })}
                  className="mt-2 w-full accent-[#1B4332]"
                />
              </label>

              <label className="block text-xs">
                <div className="flex justify-between font-medium text-[#373B42]">
                  <span>Rotation</span>
                  <span className="font-mono tabular-nums">{sketch.rotationDeg}°</span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={sketch.rotationDeg}
                  onChange={(e) => onChange({ ...sketch, rotationDeg: Number(e.target.value) })}
                  className="mt-2 w-full accent-[#1B4332]"
                />
              </label>

              <label className="block text-xs">
                <div className="flex justify-between font-medium text-[#373B42]">
                  <span>Width (ft)</span>
                  <span className="font-mono tabular-nums">{sketch.widthFt} ft</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={1000}
                  step={5}
                  value={sketch.widthFt}
                  onChange={(e) => onChange({ ...sketch, widthFt: Number(e.target.value) })}
                  className="mt-2 w-full accent-[#1B4332]"
                />
              </label>

              <label className="block text-xs">
                <div className="flex justify-between font-medium text-[#373B42]">
                  <span>Length (ft)</span>
                  <span className="font-mono tabular-nums">{sketch.lengthFt} ft</span>
                </div>
                <input
                  type="range"
                  min={80}
                  max={1000}
                  step={5}
                  value={sketch.lengthFt}
                  onChange={(e) => onChange({ ...sketch, lengthFt: Number(e.target.value) })}
                  className="mt-2 w-full accent-[#1B4332]"
                />
              </label>

              <label className="block text-xs">
                <div className="flex justify-between font-medium text-[#373B42]">
                  <span>Offset X (ft)</span>
                  <span className="font-mono tabular-nums">{sketch.offsetXFt} ft</span>
                </div>
                <input
                  type="range"
                  min={-300}
                  max={300}
                  step={2}
                  value={sketch.offsetXFt}
                  onChange={(e) => onChange({ ...sketch, offsetXFt: Number(e.target.value) })}
                  className="mt-2 w-full accent-[#1B4332]"
                />
              </label>

              <label className="block text-xs">
                <div className="flex justify-between font-medium text-[#373B42]">
                  <span>Offset Z (ft)</span>
                  <span className="font-mono tabular-nums">{sketch.offsetZFt} ft</span>
                </div>
                <input
                  type="range"
                  min={-300}
                  max={300}
                  step={2}
                  value={sketch.offsetZFt}
                  onChange={(e) => onChange({ ...sketch, offsetZFt: Number(e.target.value) })}
                  className="mt-2 w-full accent-[#1B4332]"
                />
              </label>
            </div>
            <p className="text-[11px] text-[#575B64]">
              Stored locally in this browser for fast editing without increasing cloud database costs.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

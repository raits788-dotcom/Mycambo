'use client';

import { useState, useEffect } from 'react';
import { Upload, Loader2, Check, X, Info, ShieldCheck } from 'lucide-react';
import { createBrowserClient } from '@supabase/ssr';
import imageCompression from 'browser-image-compression';
import type { WizardData } from '../page';
import { useWizardLang } from '../WizardLangContext';
import type { WizardDict } from '../i18n';

interface Props {
  data: WizardData;
  updateData: (updates: Partial<WizardData>) => void;
}

export default function Step3Photos({ data, updateData }: Props) {
  const { t } = useWizardLang();
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [config, setConfig] = useState({
    max_size_kb: 5120,        // 5 MB par défaut
    target_size_kb: 500,       // 500 KB cible après compression
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'pdf'],
  });

  // Charge la config du bucket depuis storage_settings
  useEffect(() => {
    (async () => {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );
      const { data: settings } = await supabase
        .from('storage_settings')
        .select('max_size_bytes, allowed_formats')
        .eq('bucket_name', 'partner-docs')
        .single();

      if (settings) {
        setConfig({
          max_size_kb: Math.round(settings.max_size_bytes / 1024),
          target_size_kb: 500,
          allowed_formats: settings.allowed_formats || ['jpg', 'png', 'pdf'],
        });
      }
    })();
  }, []);

  /**
   * Compresse une image en utilisant browser-image-compression
   * Retourne le fichier compressé (ou l'original si PDF)
   */
  const compressImage = async (file: File): Promise<File> => {
    // Pas de compression pour les PDF
    if (file.type === 'application/pdf') {
      return file;
    }

    // Si l'image est déjà sous la cible, on la garde
    if (file.size <= config.target_size_kb * 1024) {
      return file;
    }

    try {
      // Détecte si on est sur mobile
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

      const compressed = await imageCompression(file, {
        maxSizeMB: config.target_size_kb / 1024,  // 0.5 MB = 500 KB
        maxWidthOrHeight: isMobile ? 1280 : 1920,
        useWebWorker: !isMobile, // ← Désactive worker sur mobile
        initialQuality: 0.85,
      });

      return new File([compressed], file.name, {
        type: compressed.type || file.type,
        lastModified: Date.now(),
      });
    } catch (err) {
      console.error('Erreur compression:', err);
      return file; // En cas d'erreur, on garde l'original
    }
  };

  const handleUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slot: 'exterior' | 'interior' | 'id'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');

    // Validation : taille max autorisée (5 MB)
    if (file.size > config.max_size_kb * 1024) {
      setError(t.s4_err_too_big((config.max_size_kb / 1024).toFixed(0)));
      return;
    }

    // Validation : format
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!config.allowed_formats.includes(ext)) {
      setError(t.s4_err_format(config.allowed_formats.join(', ').toUpperCase()));
      return;
    }

    setUploading(slot);

    try {
      // 1. Compression automatique
      const originalSize = file.size;
      const fileToUpload = await compressImage(file);
      const compressedSize = fileToUpload.size;
      const savedPercent = Math.round((1 - compressedSize / originalSize) * 100);

      console.log(`📸 Compression : ${(originalSize / 1024).toFixed(0)} KB → ${(compressedSize / 1024).toFixed(0)} KB (-${savedPercent}%)`);

      // 2. Upload vers Supabase
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const filename = `temp/${Date.now()}-${slot}-${Math.random().toString(36).substring(2, 8)}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from('partner-docs')
        .upload(filename, fileToUpload);

      if (uploadErr) throw uploadErr;

      const { data: { publicUrl } } = supabase.storage
        .from('partner-docs')
        .getPublicUrl(filename);

      const field = slot === 'exterior' ? 'photo_exterior_url'
        : slot === 'interior' ? 'photo_interior_url'
        : 'photo_representative_id_url';

      updateData({ [field]: publicUrl });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(null);
      // Reset l'input pour permettre de re-uploader le même fichier
      e.target.value = '';
    }
  };

  const handleRemove = (slot: 'exterior' | 'interior' | 'id') => {
    const field = slot === 'exterior' ? 'photo_exterior_url'
      : slot === 'interior' ? 'photo_interior_url'
      : 'photo_representative_id_url';
    updateData({ [field]: '' });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-extrabold text-marine flex items-center gap-2 mb-1">
          📸 {t.s4_title}
        </h2>
        <p className="text-xs text-gris-texte">
          {t.s4_subtitle}
        </p>
      </div>

      {/* Info contraintes */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-start gap-2">
        <Info size={14} className="text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-blue-800 space-y-0.5">
          <div>
            <b>{t.s4_formats_label}</b> {config.allowed_formats.join(', ').toUpperCase()}
          </div>
          <div>
            <b>{t.s4_maxsize_label}</b> {(config.max_size_kb / 1024).toFixed(0)} MB
          </div>
          <div className="text-blue-700">
            ✨ {t.s4_compress(config.target_size_kb)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <PhotoSlot
          t={t}
          label={t.s4_exterior_label.replace('📸 ', '').replace(' *', '')}
          description={t.s4_exterior_desc}
          url={data.photo_exterior_url}
          uploading={uploading === 'exterior'}
          onUpload={(e) => handleUpload(e, 'exterior')}
          onRemove={() => handleRemove('exterior')}
          required
          discoveryBadge={t.s4_discovery_badge}
        />

        <PhotoSlot
          t={t}
          label={t.s4_interior_label.replace('📸 ', '').replace(' *', '')}
          description={t.s4_interior_desc}
          url={data.photo_interior_url}
          uploading={uploading === 'interior'}
          onUpload={(e) => handleUpload(e, 'interior')}
          onRemove={() => handleRemove('interior')}
          required
          discoveryBadge={t.s4_discovery_badge}
        />

        <PhotoSlot
          t={t}
          label={t.s4_id_label.replace('🪪 ', '')}
          description={t.s4_id_desc}
          url={data.photo_representative_id_url}
          uploading={uploading === 'id'}
          onUpload={(e) => handleUpload(e, 'id')}
          onRemove={() => handleRemove('id')}
        />
      </div>

      {/* Note : ID facultative à l'inscription, demandée à la liaison Telegram */}
      <div className="bg-[#229ED9]/7 border border-[#229ED9]/25 rounded-xl p-3 flex items-start gap-2.5">
        <ShieldCheck size={17} className="text-[#229ED9] flex-shrink-0 mt-0.5" />
        <span className="text-xs text-marine"><b>{t.s4_id_note_1}</b>{t.s4_id_note_2}</span>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}

// ─── Sous-composant PhotoSlot ─────────────────────────────────────
function PhotoSlot({
  t, label, description, url, uploading, onUpload, onRemove, required = false, discoveryBadge,
}: {
  t: WizardDict;
  label: string;
  description: string;
  url: string;
  uploading: boolean;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
  required?: boolean;
  discoveryBadge?: string;
}) {
  return (
    <div>
      <label className="flex items-center gap-2 text-xs font-bold text-gris-texte uppercase mb-1 flex-wrap">
        {label}
        {required ? (
          <span className="inline-flex items-center gap-1 text-[9px] font-extrabold text-white bg-orange-500 px-2 py-0.5 rounded-full normal-case tracking-wide">● {t.badge_required}</span>
        ) : (
          <span className="text-[9px] font-extrabold text-gris-texte bg-gris-fond border border-gris-ligne px-2 py-0.5 rounded-full normal-case tracking-wide">{t.badge_optional}</span>
        )}
      </label>
      <p className="text-[10px] text-gris-doux mb-2">{description}</p>

      {url ? (
        <div className="relative aspect-square rounded-lg overflow-hidden border border-gris-ligne group bg-gris-fond">
          {url.endsWith('.pdf') ? (
            <div className="w-full h-full flex flex-col items-center justify-center text-marine">
              <span className="text-4xl mb-2">📄</span>
              <span className="text-xs font-bold">PDF</span>
            </div>
          ) : (
            <img src={url} alt={label} className="w-full h-full object-cover" />
          )}
          <button
            type="button"
            onClick={onRemove}
            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <X size={12} />
          </button>
          <div className="absolute bottom-2 left-2 w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center">
            <Check size={12} />
          </div>
        </div>
      ) : (
        <label className="aspect-square rounded-lg border-2 border-dashed border-gris-ligne hover:border-marine cursor-pointer flex flex-col items-center justify-center text-gris-texte hover:text-marine transition-colors">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="hidden"
            onChange={onUpload}
            disabled={uploading}
          />
          {uploading ? (
            <>
              <Loader2 size={22} className="animate-spin mb-2" />
              <span className="text-xs font-bold">{t.s4_compressing}</span>
            </>
          ) : (
            <>
              <Upload size={22} className="mb-2" />
              <span className="text-xs font-bold">{t.s4_choose_file}</span>
            </>
          )}
        </label>
      )}
      {discoveryBadge && (
        <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold text-[#2d9150] bg-[#35A85B]/10 rounded-full px-2.5 py-1 mt-2">
          <Check size={11} /> {discoveryBadge}
        </div>
      )}
    </div>
  );
}
import { Languages } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageToggle({ compact = false }) {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className="inline-flex items-center rounded-xl border border-[#E6DACB] bg-white p-0.5 shadow-2xs"
      role="group"
      aria-label="Language switch"
    >
      {!compact && <Languages className="w-3.5 h-3.5 text-[#6E5649] ml-2 mr-1" />}
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
          lang === 'en'
            ? 'bg-[#3E2A20] text-white'
            : 'text-[#5C4033] hover:bg-[#F2EBE1]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('hi')}
        className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
          lang === 'hi'
            ? 'bg-[#C86D44] text-white'
            : 'text-[#5C4033] hover:bg-[#F2EBE1]'
        }`}
      >
        हिं
      </button>
    </div>
  );
}

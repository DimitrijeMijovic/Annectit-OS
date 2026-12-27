'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

export type Lang = 'sr' | 'en';

const dict = {
  sr: {
    brandSub: 'Nabavka v3.0 · Dubai',
    navDashboard: 'Početna',
    navProjects: 'Projekti (G0–G7)',
    navBoq: 'BOQ & Audit',
    navRfqs: 'RFQ & Ponude Fabrika',
    navOffers: 'Ponude Klijentima',
    navOrders: 'Narudžbenice (PO)',
    navQc: 'QC Inspekcije',
    navFactories: 'Fabrike (Kina / EU)',
    navClients: 'Klijenti',
    navAudit: 'Audit Trail',
    navMail: 'Loopia Email Hub',
    langLabel: 'Jezik',
    dashTitle: 'Annectit Procurement OS',
    dashSub: 'Centralni operativni sistem za nabavku, kontrolu kvaliteta i ponude',
    statProjects: 'Aktivni projekti',
    statOffers: 'Ponude klijentima',
    statFactories: 'Fabrike u bazi',
    statClients: 'Klijenti',
    quickActions: 'Brze akcije',
    qaNewProject: 'Otvori projekte (G0–G7)',
    qaNewOffer: 'Kreiraj ponudu (Ručno / Excel / PDF)',
    qaRfq: 'RFQ & Poređenje ponuda',
    qaMail: 'Loopia Email Hub',
  },
  en: {
    brandSub: 'Procurement v3.0 · Dubai',
    navDashboard: 'Dashboard',
    navProjects: 'Projects (G0–G7)',
    navBoq: 'BOQ & Audit',
    navRfqs: 'RFQ & Factory Quotes',
    navOffers: 'Client Offers',
    navOrders: 'Purchase Orders (PO)',
    navQc: 'QC Inspections',
    navFactories: 'Factories (China / EU)',
    navClients: 'Clients',
    navAudit: 'Audit Trail',
    navMail: 'Loopia Email Hub',
    langLabel: 'Language',
    dashTitle: 'Annectit Procurement OS',
    dashSub: 'Central operating system for procurement, quality control, and client offers',
    statProjects: 'Active Projects',
    statOffers: 'Client Offers',
    statFactories: 'Factories in Database',
    statClients: 'Clients',
    quickActions: 'Quick Actions',
    qaNewProject: 'Open Projects (G0–G7)',
    qaNewOffer: 'Create Offer (Manual / Excel / PDF)',
    qaRfq: 'RFQ & Bid Leveling',
    qaMail: 'Loopia Email Hub',
  },
} as const;

export type DictKey = keyof typeof dict.sr;

interface LangContextType {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: DictKey) => string;
}

const LangContext = createContext<LangContextType>({
  lang: 'sr',
  setLang: () => {},
  t: (k) => dict.sr[k],
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('sr');

  useEffect(() => {
    const saved = localStorage.getItem('annectit_lang');
    if (saved === 'en' || saved === 'sr') {
      setLangState(saved);
      document.documentElement.lang = saved;
    }
  }, []);

  function setLang(next: Lang) {
    setLangState(next);
    localStorage.setItem('annectit_lang', next);
    document.documentElement.lang = next;
  }

  function t(key: DictKey): string {
    return dict[lang][key];
  }

  return (
    <LangContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}

export function LanguageSwitcher({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    <div className={`inline-flex rounded-lg p-0.5 border text-xs font-semibold ${dark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
      <button
        type="button"
        onClick={() => setLang('sr')}
        className={`px-2.5 py-1 rounded-md transition ${lang === 'sr' ? 'bg-emerald-600 text-white' : dark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'}`}
      >
        SR
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-2.5 py-1 rounded-md transition ${lang === 'en' ? 'bg-emerald-600 text-white' : dark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'}`}
      >
        EN
      </button>
    </div>
  );
}

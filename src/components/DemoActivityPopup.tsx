import { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { DemoActivityRecord } from '../shared/types';
import { apiRequest } from '../lib/api';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const SEEN_NAMES_STORAGE_KEY = 'cash_weekly_demo_names_v3';

const AVATAR_POOL = [
  '/src/assets/images/demo_client_david_1796140184345.jpg',
  '/src/assets/images/demo_client_sarah_1796140185469.jpg',
  '/src/assets/images/demo_client_michael_1796140186893.jpg',
  '/src/assets/images/demo_client_james_1796140185970.jpg',
];

type TestimonialMethod = 'cash_app' | 'bitcoin' | 'chime' | 'bank_transfer';

interface TestimonialProfile {
  name: string;
  country: 'United States';
  amount: string;
  method: TestimonialMethod;
  maskedTag: string;
}

// All withdrawal pop-up testimonials feature United States clients across Cash App, Bitcoin, Chime, and Bank Transfer.
const GLOBAL_TESTIMONIAL_PROFILES: TestimonialProfile[] = [
  { name: 'David Johnson', country: 'United States', amount: '$5,000', method: 'cash_app', maskedTag: '$DavidJ***' },
  { name: 'Sarah Williams', country: 'United States', amount: '$3,500', method: 'chime', maskedTag: '$SarahW***' },
  { name: 'Michael Brown', country: 'United States', amount: '$7,000', method: 'bitcoin', maskedTag: 'bc1q9k***' },
  { name: 'James Wilson', country: 'United States', amount: '$2,800', method: 'bank_transfer', maskedTag: 'Acct:****4821' },
  { name: 'Aaliyah Brooks', country: 'United States', amount: '$30,000', method: 'cash_app', maskedTag: '$AaliyB***' },
  { name: 'Marcus Thompson', country: 'United States', amount: '$10,000', method: 'chime', maskedTag: '$MarcuT***' },
  { name: 'Emily Robinson', country: 'United States', amount: '$5,000', method: 'bank_transfer', maskedTag: 'Acct:****9104' },
  { name: 'Tyler Mitchell', country: 'United States', amount: '$15,000', method: 'bitcoin', maskedTag: 'bc1q4a***' },
  { name: 'Hannah Green', country: 'United States', amount: '$3,500', method: 'cash_app', maskedTag: '$HannaG***' },
  { name: 'Jordan Parker', country: 'United States', amount: '$7,000', method: 'chime', maskedTag: '$JordaP***' },
  { name: 'Madison King', country: 'United States', amount: '$20,000', method: 'bitcoin', maskedTag: 'bc1q7m***' },
  { name: 'Brandon Lewis', country: 'United States', amount: '$5,000', method: 'bank_transfer', maskedTag: 'Acct:****3390' },
  { name: 'Ashley Carter', country: 'United States', amount: '$2,000', method: 'cash_app', maskedTag: '$AshleC***' },
  { name: 'Derrick Harris', country: 'United States', amount: '$25,000', method: 'bitcoin', maskedTag: 'bc1q2n***' },
  { name: 'Brianna Adams', country: 'United States', amount: '$7,000', method: 'chime', maskedTag: '$BrianA***' },
  { name: 'Kevin Turner', country: 'United States', amount: '$10,000', method: 'bank_transfer', maskedTag: 'Acct:****7518' },
  { name: 'Destiny Walker', country: 'United States', amount: '$15,000', method: 'cash_app', maskedTag: '$DestiW***' },
  { name: 'Caleb Foster', country: 'United States', amount: '$3,500', method: 'bitcoin', maskedTag: 'bc1q8p***' },
  { name: 'Kayla Nelson', country: 'United States', amount: '$5,000', method: 'chime', maskedTag: '$KaylaN***' },
  { name: 'Trevor Bennett', country: 'United States', amount: '$7,000', method: 'bank_transfer', maskedTag: 'Acct:****6042' },
  { name: 'Jasmine Wright', country: 'United States', amount: '$10,000', method: 'cash_app', maskedTag: '$JasmiW***' },
  { name: 'Austin Hayes', country: 'United States', amount: '$20,000', method: 'bitcoin', maskedTag: 'bc1q3r***' },
  { name: 'Lauren Phillips', country: 'United States', amount: '$3,500', method: 'chime', maskedTag: '$LaureP***' },
  { name: 'Isaiah Collins', country: 'United States', amount: '$5,000', method: 'bank_transfer', maskedTag: 'Acct:****8293' },
  { name: 'Savannah Reed', country: 'United States', amount: '$15,000', method: 'cash_app', maskedTag: '$SavanR***' },
  { name: 'Cameron Price', country: 'United States', amount: '$7,000', method: 'bitcoin', maskedTag: 'bc1q5t***' },
  { name: 'Morgan Bryant', country: 'United States', amount: '$2,000', method: 'chime', maskedTag: '$MorgaB***' },
  { name: 'Malik Jenkins', country: 'United States', amount: '$25,000', method: 'bank_transfer', maskedTag: 'Acct:****1947' },
  { name: 'Sydney Powell', country: 'United States', amount: '$10,000', method: 'cash_app', maskedTag: '$SydneP***' },
  { name: 'Nathan Perry', country: 'United States', amount: '$5,000', method: 'bitcoin', maskedTag: 'bc1q6v***' },
  { name: 'Brielle Howard', country: 'United States', amount: '$3,500', method: 'chime', maskedTag: '$BrielH***' },
  { name: 'Devin Ross', country: 'United States', amount: '$15,000', method: 'bank_transfer', maskedTag: 'Acct:****5261' },
  { name: 'Chloe Simmons', country: 'United States', amount: '$7,000', method: 'cash_app', maskedTag: '$ChloeS***' },
  { name: 'Logan Griffin', country: 'United States', amount: '$10,000', method: 'bitcoin', maskedTag: 'bc1q1w***' },
  { name: 'Taylor Coleman', country: 'United States', amount: '$5,000', method: 'chime', maskedTag: '$TayloC***' },
  { name: 'Elijah Ward', country: 'United States', amount: '$30,000', method: 'bank_transfer', maskedTag: 'Acct:****4480' },
  { name: 'Sierra Murphy', country: 'United States', amount: '$3,500', method: 'cash_app', maskedTag: '$SierrM***' },
  { name: 'Andre Washington', country: 'United States', amount: '$20,000', method: 'bitcoin', maskedTag: 'bc1q9x***' },
  { name: 'Haley Rogers', country: 'United States', amount: '$7,000', method: 'chime', maskedTag: '$HaleyR***' },
  { name: 'Xavier Bell', country: 'United States', amount: '$5,000', method: 'bank_transfer', maskedTag: 'Acct:****7109' },
  { name: 'Brooke Richardson', country: 'United States', amount: '$10,000', method: 'cash_app', maskedTag: '$BrookR***' },
  { name: 'Dante Cooper', country: 'United States', amount: '$15,000', method: 'bitcoin', maskedTag: 'bc1q4z***' },
  { name: 'Victoria Cox', country: 'United States', amount: '$3,500', method: 'chime', maskedTag: '$VictoC***' },
  { name: 'Hunter Bailey', country: 'United States', amount: '$2,000', method: 'bank_transfer', maskedTag: 'Acct:****6355' },
  { name: 'Maya Rivera', country: 'United States', amount: '$25,000', method: 'cash_app', maskedTag: '$MayaR***' },
  { name: 'Garrett Long', country: 'United States', amount: '$5,000', method: 'bitcoin', maskedTag: 'bc1q7c***' },
  { name: 'Kendra Sanders', country: 'United States', amount: '$7,000', method: 'chime', maskedTag: '$KendrS***' },
  { name: 'Blake Hughes', country: 'United States', amount: '$10,000', method: 'bank_transfer', maskedTag: 'Acct:****2840' },
  { name: 'Paige Patterson', country: 'United States', amount: '$3,500', method: 'cash_app', maskedTag: '$PaigeP***' },
  { name: 'Damon Flores', country: 'United States', amount: '$15,000', method: 'bitcoin', maskedTag: 'bc1q2d***' },
  { name: 'Gabriella Foster', country: 'United States', amount: '$8,500', method: 'chime', maskedTag: '$GabbyF***' },
  { name: 'Isaiah Bennett', country: 'United States', amount: '$12,000', method: 'bank_transfer', maskedTag: 'Acct:****9012' },
];

function methodDisplayName(method: TestimonialMethod): string {
  switch (method) {
    case 'bitcoin':
      return 'Bitcoin';
    case 'chime':
      return 'Chime';
    case 'bank_transfer':
      return 'Bank Transfer';
    case 'cash_app':
      return 'Cash App';
  }
}

function buildGlobalPool(): DemoActivityRecord[] {
  const today = new Date().toISOString().slice(0, 10);
  const now = new Date().toISOString();
  return GLOBAL_TESTIMONIAL_PROFILES.map((p, idx) => {
    const cleanName = p.name.replace(/([a-z])([A-Z])/g, '$1 $2');
    const methodLabel = methodDisplayName(p.method);
    const formattedTag =
      p.method === 'bitcoin'
        ? `BTC:${p.maskedTag}`
        : p.maskedTag;
    return {
      id: 1000 + idx,
      clientName: cleanName,
      cashTag: formattedTag,
      avatarUrl: AVATAR_POOL[idx % AVATAR_POOL.length],
      message: `${cleanName} (United States) just withdrew ${p.amount} via ${methodLabel}.`,
      activityDate: today,
      active: true,
      sortOrder: idx,
      updatedAt: now,
    };
  });
}

function readWeeklySeenNames(): Record<string, number> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(SEEN_NAMES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    const cutoff = Date.now() - SEVEN_DAYS_MS;
    const pruned: Record<string, number> = {};
    for (const [key, ts] of Object.entries(parsed)) {
      if (typeof ts === 'number' && ts > cutoff) {
        pruned[key] = ts;
      }
    }
    return pruned;
  } catch {
    return {};
  }
}

function markNameSeenThisWeek(name: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const seen = readWeeklySeenNames();
    seen[name.trim().toLowerCase()] = Date.now();
    window.localStorage.setItem(SEEN_NAMES_STORAGE_KEY, JSON.stringify(seen));
  } catch {
    // ignore quota errors
  }
}

function pickNextWeeklyUniqueDemo(pool: DemoActivityRecord[], currentName?: string): DemoActivityRecord {
  const seen = readWeeklySeenNames();
  const available = pool.filter((item) => {
    const key = item.clientName.trim().toLowerCase();
    return !seen[key] && key !== (currentName || '').trim().toLowerCase();
  });

  if (available.length > 0) {
    const picked = available[Math.floor(Math.random() * available.length)];
    markNameSeenThisWeek(picked.clientName);
    return picked;
  }

  const sortedByOldest = [...pool].sort((a, b) => {
    const tsA = seen[a.clientName.trim().toLowerCase()] || 0;
    const tsB = seen[b.clientName.trim().toLowerCase()] || 0;
    return tsA - tsB;
  });
  const picked = sortedByOldest[0] || pool[0];
  if (picked) markNameSeenThisWeek(picked.clientName);
  return picked;
}

function detectTestimonialMethod(item: DemoActivityRecord): TestimonialMethod {
  const tag = (item.cashTag || '').trim();
  const msg = (item.message || '').trim();
  if (
    /^btc:/i.test(tag) ||
    /^bc1/i.test(tag) ||
    /^[13][a-km-zA-HJ-NP-Z1-9]{4,}/.test(tag) ||
    /\b(bitcoin|btc)\b/i.test(msg)
  ) {
    return 'bitcoin';
  }
  if (/\bchime\b/i.test(msg) || /^chime:/i.test(tag)) {
    return 'chime';
  }
  if (/\b(bank transfer|wire transfer|dollar account)\b/i.test(msg) || /^(bank|acct):/i.test(tag)) {
    return 'bank_transfer';
  }
  return 'cash_app';
}

function formatIncompleteCashtag(cashTag?: string, clientName?: string): string {
  const raw = (cashTag || '').trim();
  if (raw) {
    const withDollar = raw.startsWith('$') ? raw : `$${raw}`;
    if (withDollar.includes('*') || withDollar.includes('•')) {
      return withDollar;
    }
    const body = withDollar.slice(1);
    const visible = body.slice(0, Math.min(6, Math.max(3, Math.ceil(body.length / 2))));
    return `$${visible}***`;
  }
  const cleanName = (clientName || 'Client').replace(/[^A-Za-z0-9]/g, '');
  const prefix = cleanName.slice(0, Math.min(6, Math.max(3, cleanName.length))) || 'User';
  return `$${prefix}***`;
}

function formatIncompleteBitcoinTag(cashTag?: string): string {
  const raw = (cashTag || '').trim().replace(/^btc:/i, '').trim();
  if (raw) {
    if (raw.includes('*') || raw.includes('•')) return raw;
    const visible = raw.slice(0, Math.min(6, Math.max(4, Math.ceil(raw.length / 2))));
    return `${visible}***`;
  }
  return 'bc1q•••***';
}

function formatIncompleteBankTag(cashTag?: string): string {
  const raw = (cashTag || '').trim().replace(/^(bank|acct):/i, '').trim();
  if (raw) {
    if (raw.includes('*') || raw.includes('•')) return raw;
    const tail = raw.slice(-4);
    return `••••${tail}`;
  }
  return '••••4821';
}

interface DemoActivityPopupProps {
  bottomOffsetClass?: string;
  refreshKey?: number;
}

export function DemoActivityPopup({
  bottomOffsetClass = 'bottom-4',
  refreshKey = 0,
}: DemoActivityPopupProps) {
  const [pool, setPool] = useState<DemoActivityRecord[]>(() => buildGlobalPool());
  const [activeDemo, setActiveDemo] = useState<DemoActivityRecord>(() => pickNextWeeklyUniqueDemo(buildGlobalPool()));
  const [rotationCount, setRotationCount] = useState(0);
  const [demoDismissed, setDemoDismissed] = useState(false);

  const loadDemoActivities = useCallback(async () => {
    const globalPool = buildGlobalPool();
    try {
      const res = await apiRequest<{ activities: DemoActivityRecord[] }>('/api/public/demo-activities');
      if (res.activities && res.activities.length > 0) {
        const merged = res.activities.filter((a) => !/\((Japan|Spain|Nigeria|India|UAE|France|Mexico|Egypt|Denmark|Singapore|Brazil|Ghana|Bulgaria|Netherlands|Senegal|Germany|South Korea|Portugal|Kenya|New Zealand|Colombia|Norway|Morocco|Canada|Greece|South Africa|Austria|Turkey|Argentina|Czechia|Jordan|Belgium|Switzerland|Malaysia|United Kingdom|Peru|Poland|Chile|Taiwan|Croatia|Lebanon|Finland|Vietnam|Saudi Arabia|Jamaica|Australia|Ireland|Italy|Sweden)\)/i.test(a.message));
        const existingNames = new Set(merged.map((a) => a.clientName.trim().toLowerCase()));
        for (const gp of globalPool) {
          if (!existingNames.has(gp.clientName.trim().toLowerCase())) {
            merged.push(gp);
          }
        }
        setPool(merged);
        return;
      }
    } catch {
      // Keep global pool
    }
    setPool(globalPool);
  }, []);

  useEffect(() => {
    void loadDemoActivities();
  }, [loadDemoActivities, refreshKey]);

  useEffect(() => {
    const handleStaticSync = () => {
      void loadDemoActivities();
    };
    window.addEventListener('cash:static-sync', handleStaticSync);
    return () => {
      window.removeEventListener('cash:static-sync', handleStaticSync);
    };
  }, [loadDemoActivities]);

  useEffect(() => {
    if (demoDismissed) return;
    const timer = window.setInterval(() => {
      setActiveDemo((prev) => pickNextWeeklyUniqueDemo(pool, prev?.clientName));
      setRotationCount((c) => c + 1);
      void loadDemoActivities();
    }, 45_000);
    return () => window.clearInterval(timer);
  }, [demoDismissed, pool, loadDemoActivities]);

  const method = activeDemo ? detectTestimonialMethod(activeDemo) : 'cash_app';
  const methodTitle = methodDisplayName(method);

  return (
    <AnimatePresence mode="wait">
      {!demoDismissed && activeDemo && (
        <motion.div
          key={`${activeDemo.id}-${rotationCount}`}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.28 }}
          className={`fixed ${bottomOffsetClass} right-4 left-4 sm:left-auto sm:w-96 z-20 rounded-2xl bg-white/95 dark:bg-[#0A0A0A]/95 backdrop-blur-md border-2 border-[#008A20]/30 dark:border-[#00ED3B]/25 shadow-2xl p-3.5 flex items-center gap-3.5`}
          role="status"
          aria-live="polite"
        >
          <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-[#00D632]/15 border border-[#008A20]/35 dark:border-[#00ED3B]/35 shrink-0">
            <img
              src={activeDemo.avatarUrl}
              alt={activeDemo.clientName}
              referrerPolicy="no-referrer"
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.fallbackApplied) {
                  img.dataset.fallbackApplied = '1';
                  img.src = AVATAR_POOL[0];
                }
              }}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-mono font-bold text-[#007D1C] dark:text-[#00ED3B] truncate">
              Verified {methodTitle} payout · United States · {activeDemo.activityDate}
            </p>
            <p className="text-xs font-semibold leading-snug text-neutral-900 dark:text-[#F5F5F5] mt-0.5 break-words">
              {activeDemo.message}
            </p>
            <p className="text-[11px] font-mono text-neutral-700 dark:text-[#A1A1A1] mt-1 truncate">
              {method === 'bitcoin' ? (
                <>
                  Bitcoin Wallet (USA):{' '}
                  <span className="font-bold text-[#007D1C] dark:text-[#00ED3B]">
                    {formatIncompleteBitcoinTag(activeDemo.cashTag)}
                  </span>{' '}
                  · Paid
                </>
              ) : method === 'chime' ? (
                <>
                  Chime (USA):{' '}
                  <span className="font-bold text-[#007D1C] dark:text-[#00ED3B]">
                    {formatIncompleteCashtag(activeDemo.cashTag, activeDemo.clientName)}
                  </span>{' '}
                  · Paid
                </>
              ) : method === 'bank_transfer' ? (
                <>
                  Bank Transfer (USA):{' '}
                  <span className="font-bold text-[#007D1C] dark:text-[#00ED3B]">
                    {formatIncompleteBankTag(activeDemo.cashTag)}
                  </span>{' '}
                  · Paid
                </>
              ) : (
                <>
                  Cash App (USA):{' '}
                  <span className="font-bold text-[#007D1C] dark:text-[#00ED3B]">
                    {formatIncompleteCashtag(activeDemo.cashTag, activeDemo.clientName)}
                  </span>{' '}
                  · Acct ••••
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDemoDismissed(true)}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 dark:text-[#A1A1A1] dark:hover:text-white transition-colors shrink-0 cursor-pointer"
            aria-label="Dismiss testimonial popup"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

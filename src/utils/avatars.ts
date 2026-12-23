import avatarMallika from '../assets/images/avatar_mallika_1797953691216.jpg';
import avatarEmily from '../assets/images/avatar_emily_1797953692303.jpg';
import avatarMarcus from '../assets/images/avatar_marcus_1797953692307.jpg';
import avatarPriya from '../assets/images/avatar_priya_1797953692099.jpg';
import avatarAhmed from '../assets/images/avatar_ahmed_1797953694052.jpg';

export const AVATAR_MAP: Record<string, string> = {
  mallika: avatarMallika,
  emily: avatarEmily,
  marcus: avatarMarcus,
  priya: avatarPriya,
  ahmed: avatarAhmed,
};

export function getAvatarColor(name: string): string {
  const palette = [
    'bg-[#E54F38]/12 text-[#C43E29] dark:bg-[#E54F38]/20 dark:text-[#F48A79]',
    'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
    'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300',
    'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % palette.length;
  }
  return palette[Math.abs(hash)];
}

import handA from '@/images/cut-hand-a';
import handB from '@/images/cut-hand-b';
import handC from '@/images/cut-hand-c';
import handD from '@/images/cut-hand-d';
import standA from '@/images/cut-stand-a';
import standB from '@/images/cut-stand-b';
import strapA from '@/images/cut-strap-a';
import strapB from '@/images/cut-strap-b';
import strapC from '@/images/cut-strap-c';
import strapD from '@/images/cut-strap-d';
import strapE from '@/images/cut-strap-e';
import walkA from '@/images/cut-walk-a';
import walkB from '@/images/cut-walk-b';
import walkC from '@/images/cut-walk-c';
import walkD from '@/images/cut-walk-d';
import walkE from '@/images/cut-walk-e';
import walkF from '@/images/cut-walk-f';
import walkG from '@/images/cut-walk-g';
import walkH from '@/images/cut-walk-h';

/** The clay people. Everyone who walks faces the end of the line; `mir` turns a whole scene round for Arabic. */
export const walkers = [walkA, walkB, walkC, walkD, walkE, walkF, walkG, walkH] as const;
export const hands = [handA, handB, handC, handD] as const;
/** One arm up: holding a strap, stopping a microbus, or asking a question. */
export const armsUp = [strapA, strapB, strapC, strapD, strapE] as const;
export const standing = [standA, standB] as const;

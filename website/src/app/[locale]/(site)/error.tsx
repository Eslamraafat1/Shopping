'use client';
import { Lost } from '@/components/ui/lost';

export default function Failure({ error, reset }: { error: Error; reset: () => void }) { return <Lost inside failed={{ error, reset }} />; }

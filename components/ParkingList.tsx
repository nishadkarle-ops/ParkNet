'use client';

import { motion, AnimatePresence } from 'framer-motion';
import ParkingCard from './ParkingCard';
import { ParkingData } from '@/services/parkingApi';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

interface ParkingListProps {
  parkings: ParkingData[];
  onReserve?: (parking: ParkingData) => void;
}

export default function ParkingList({ parkings, onReserve }: ParkingListProps) {
  if (!parkings || parkings.length === 0) return null;

  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8"
    >
      <AnimatePresence mode="popLayout">
        {parkings.map((parking) => (
          <ParkingCard key={parking.id} parking={parking} onReserve={onReserve} />
        ))}
      </AnimatePresence>
    </motion.div>
  );
}

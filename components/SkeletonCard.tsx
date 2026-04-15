'use client';

export default function SkeletonCard() {
  return (
    <div className="bg-white rounded-[2.5rem] p-6 shadow-sm border border-slate-100 animate-pulse">
      <div className="h-8 bg-slate-100 rounded-xl w-3/4 mb-4"></div>
      <div className="h-4 bg-slate-100 rounded-lg w-1/2 mb-8"></div>
      
      <div className="h-40 bg-slate-50 rounded-3xl mb-6"></div>
      
      <div className="space-y-4">
        <div className="h-6 bg-slate-100 rounded-full w-1/3"></div>
        <div className="h-3 bg-slate-50 rounded-full w-full"></div>
        <div className="flex justify-between items-center pt-4 border-t border-slate-50 mt-4">
          <div className="h-8 bg-slate-100 rounded-lg w-1/4"></div>
          <div className="h-10 bg-slate-100 rounded-xl w-10"></div>
        </div>
      </div>
    </div>
  );
}

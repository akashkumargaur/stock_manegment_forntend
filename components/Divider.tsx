import React from 'react';

const Divider: React.FC = () => {
  return (
    <div className="flex flex-col justify-center self-stretch px-4 mt-4 w-full rounded-lg min-h-[1px]">
      <div className="flex w-full bg-zinc-300 min-h-[1px]" />
    </div>
  );
};

export default Divider;
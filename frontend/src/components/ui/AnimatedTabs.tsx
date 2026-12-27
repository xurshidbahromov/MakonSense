import React from 'react';
import { motion } from 'motion/react';

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: string;
}

interface AnimatedTabsProps<T extends string = string> {
  tabs: TabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  layoutId?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export const AnimatedTabs = <T extends string>({
  tabs,
  activeId,
  onChange,
  layoutId = 'animated-tab-pill',
  className = '',
  size = 'md',
  fullWidth = false,
}: AnimatedTabsProps<T>) => {
  const sizeClasses = {
    sm: 'py-1.5 px-3 text-xs',
    md: 'py-2.5 px-4 text-xs sm:text-sm',
    lg: 'py-3 px-6 text-sm sm:text-base',
  };

  const iconSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-4.5 h-4.5',
  };

  return (
    <div
      role="tablist"
      className={`relative p-1.5 rounded-full bg-[#F5F6F5]/90 dark:bg-[#131517] border border-black/[0.08] dark:border-white/[0.09] flex items-center gap-1 select-none ${
        fullWidth ? 'w-full' : 'inline-flex'
      } ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeId;
        const Icon = tab.icon;

        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative z-10 flex items-center justify-center gap-2 font-semibold rounded-full transition-colors duration-150 cursor-pointer ${
              fullWidth ? 'flex-1' : ''
            } ${sizeClasses[size]} ${
              isActive
                ? 'text-white dark:text-[#0A0B0C]'
                : 'text-[#5C635F] hover:text-[#111312] dark:text-[#9CA3AF] dark:hover:text-white'
            }`}
          >
            {isActive && (
              <motion.div
                layoutId={layoutId}
                transition={{
                  type: 'spring',
                  stiffness: 460,
                  damping: 34,
                  mass: 0.8,
                }}
                className="absolute inset-0 rounded-full bg-[#111312] dark:bg-[#F4F4F5] shadow-sm"
              />
            )}

            {Icon && (
              <Icon
                className={`relative z-10 transition-colors duration-150 ${iconSizes[size]} ${
                  isActive
                    ? 'text-white dark:text-[#0A0B0C]'
                    : 'text-[#737A76] dark:text-[#71717A]'
                }`}
              />
            )}

            <span className="relative z-10 whitespace-nowrap">{tab.label}</span>

            {tab.badge && (
              <span
                className={`relative z-10 text-[10px] font-mono px-1.5 py-0.5 rounded-full font-semibold transition-colors ${
                  isActive
                    ? 'bg-white/15 text-white dark:bg-black/10 dark:text-[#0A0B0C]'
                    : 'bg-black/[0.05] dark:bg-white/[0.08] text-[#5C635F] dark:text-[#9CA3AF]'
                }`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default AnimatedTabs;

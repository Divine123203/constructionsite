'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * ArchitecturalShowcase Component for MMBM Properties
 * 
 * Features:
 * - Day-to-Night clip-path lighting scrubber (Mouse drag, Touch drag, Keyboard ArrowLeft/Right)
 * - Preset pill controls (Morning Light 100%, 50/50 Split, Evening Ambience 0%)
 * - Dynamic architectural context pill reflecting active daylighting vs evening illumination
 * - 12-column responsive Bento Space Explorer with hover scale micro-interactions & sliding glass metric badges
 * - Solid Charcoal (#181816) trust card with verified metrics and interactive quick-filter pills
 * - Zero scroll-locking (natural viewport overflow on desktop & mobile)
 */

export default function ArchitecturalShowcase({
  dayImage = '/images/villa-day.jpg',
  nightImage = '/images/villa-night.jpg',
  interiorImage = '/images/interior-living.jpg',
  aerialImage = '/images/aerial-estate.jpg',
  onScheduleViewing,
  onFilterSelect
}) {
  const [sliderPos, setSliderPos] = useState(50); // 0 to 100
  const [isDragging, setIsDragging] = useState(false);
  const [activeFilter, setActiveFilter] = useState(null);
  const containerRef = useRef(null);

  // Compute position from clientX coordinate
  const handleMove = useCallback((clientX) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percentage = Math.round((x / rect.width) * 1000) / 10;
    setSliderPos(percentage);
  }, []);

  const handleMouseDown = (e) => {
    setIsDragging(true);
    handleMove(e.clientX);
  };

  const handleTouchStart = (e) => {
    setIsDragging(true);
    if (e.touches && e.touches[0]) {
      handleMove(e.touches[0].clientX);
    }
  };

  useEffect(() => {
    const handleGlobalMouseMove = (e) => {
      if (!isDragging) return;
      handleMove(e.clientX);
    };

    const handleGlobalTouchMove = (e) => {
      if (!isDragging || !e.touches || !e.touches[0]) return;
      handleMove(e.touches[0].clientX);
    };

    const handleGlobalMouseUp = () => {
      if (isDragging) setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleGlobalMouseMove);
      window.addEventListener('mouseup', handleGlobalMouseUp);
      window.addEventListener('touchmove', handleGlobalTouchMove, { passive: true });
      window.addEventListener('touchend', handleGlobalMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
      window.removeEventListener('touchmove', handleGlobalTouchMove);
      window.removeEventListener('touchend', handleGlobalMouseUp);
    };
  }, [isDragging, handleMove]);

  // Keyboard accessibility: ArrowLeft / ArrowRight adjust split by 5%
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setSliderPos((prev) => Math.max(0, prev - 5));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setSliderPos((prev) => Math.min(100, prev + 5));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setSliderPos(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setSliderPos(100);
    }
  };

  const isDayMode = sliderPos >= 50;

  const handleCtaClick = () => {
    if (onScheduleViewing) {
      onScheduleViewing();
    } else {
      const contactSection = document.getElementById('contact');
      if (contactSection) {
        contactSection.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const filterOptions = ['4-Bed Villas', 'Waterfront Plots', 'Off-Plan Investment'];

  return (
    <section 
      id="showcase" 
      className="relative w-full bg-[#F4F0EA] text-[#181816] py-24 md:py-32 px-5 sm:px-8 lg:px-12 font-sans selection:bg-[#181816] selection:text-[#F4F0EA]"
      style={{
        fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
      }}
    >
      <div className="max-w-[1400px] mx-auto space-y-12 md:space-y-16">
        
        {/* ========================================================= */}
        {/* 1. ASYMMETRIC SPLIT HEADER                                */}
        {/* ========================================================= */}
        <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end pb-8 border-b border-[#E2DBD0]">
          {/* Left Column: Eyebrow + Editorial Display Headline */}
          <div className="lg:col-span-7 space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] tracking-[0.25em] font-semibold text-[#8C8275] uppercase">
              <span className="w-2 h-2 rounded-full bg-[#C5A880]"></span>
              SIGNATURE ARCHITECTURE • MMBM
            </div>
            <h2 
              className="text-4xl sm:text-5xl lg:text-6xl leading-[1.08] font-normal tracking-[-0.02em] text-[#181816]"
              style={{ fontFamily: "'Cormorant Garamond', 'Playfair Display', Georgia, serif" }}
            >
              Designed for stillness. <br className="hidden sm:inline" />
              <span className="italic font-light text-[#59534B]">Built for legacy.</span>
            </h2>
          </div>

          {/* Right Column: 2-Sentence Brand Statement + Subtle Link */}
          <div className="lg:col-span-5 flex flex-col justify-end space-y-4">
            <p className="text-[15px] sm:text-base leading-relaxed text-[#59534B] font-normal">
              MMBM harmonizes bioclimatic daylighting with raw quarried limestone and smart ambient lighting scenes. Every residence is meticulously engineered as a generational sanctuary where nature, climate, and modern luxury live in effortless balance.
            </p>
            <div className="pt-1">
              <a 
                href="#listings" 
                className="group inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] font-semibold text-[#181816] hover:text-[#C5A880] transition-colors duration-300"
              >
                <span>Explore All Developments</span>
                <span className="inline-block transition-transform duration-300 group-hover:translate-x-1">→</span>
              </a>
            </div>
          </div>
        </header>

        {/* ========================================================= */}
        {/* 2. PART A: DAY-TO-NIGHT LIGHTING SCRUBBER (CENTERPIECE)    */}
        {/* ========================================================= */}
        <div className="space-y-4">
          {/* Preset Lighting Mode Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 bg-[#EAE4D9] p-1 rounded-full border border-[#E2DBD0]/60">
              <button
                type="button"
                onClick={() => setSliderPos(100)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all duration-300 ${
                  sliderPos === 100 
                    ? 'bg-[#181816] text-[#F4F0EA] shadow-sm' 
                    : 'text-[#6B6358] hover:text-[#181816]'
                }`}
              >
                Morning Light
              </button>
              <button
                type="button"
                onClick={() => setSliderPos(50)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all duration-300 ${
                  sliderPos === 50 
                    ? 'bg-[#181816] text-[#F4F0EA] shadow-sm' 
                    : 'text-[#6B6358] hover:text-[#181816]'
                }`}
              >
                50/50 Split
              </button>
              <button
                type="button"
                onClick={() => setSliderPos(0)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium tracking-wide transition-all duration-300 ${
                  sliderPos === 0 
                    ? 'bg-[#181816] text-[#F4F0EA] shadow-sm' 
                    : 'text-[#6B6358] hover:text-[#181816]'
                }`}
              >
                Evening Ambience
              </button>
            </div>

            <div className="text-[12px] text-[#8C8275] tracking-wide hidden sm:block">
              Drag scrubber or use <kbd className="px-1.5 py-0.5 bg-[#EAE4D9] rounded border border-[#DDD5C7] text-[10px] font-mono">←</kbd> <kbd className="px-1.5 py-0.5 bg-[#EAE4D9] rounded border border-[#DDD5C7] text-[10px] font-mono">→</kbd> keys
            </div>
          </div>

          {/* Interactive Comparison Scrubber Container */}
          <div
            ref={containerRef}
            role="slider"
            aria-label="Day to Night Architectural Illumination comparison"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={sliderPos}
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            className="relative w-full aspect-[16/9] max-h-[640px] rounded-2xl overflow-hidden cursor-ew-resize select-none border border-[#E2DBD0] shadow-[0_20px_50px_rgba(24,24,22,0.08)] bg-[#181816] focus:outline-none focus:ring-2 focus:ring-[#C5A880]/60"
          >
            {/* Night Layer (Base background) */}
            <img
              src={nightImage}
              alt="MMBM Signature Villa - Evening Architectural Illumination"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />

            {/* Day Layer (Clipped overlay) */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                clipPath: `polygon(0 0, ${sliderPos}% 0, ${sliderPos}% 100%, 0 100%)`,
                WebkitClipPath: `polygon(0 0, ${sliderPos}% 0, ${sliderPos}% 100%, 0 100%)`
              }}
            >
              <img
                src={dayImage}
                alt="MMBM Signature Villa - Bioclimatic Daylight"
                className="absolute inset-0 w-full h-full object-cover"
              />
            </div>

            {/* Vertical Hairline Divider & Glassmorphic Drag Handle */}
            <div
              className="absolute top-0 bottom-0 pointer-events-none transition-transform duration-75"
              style={{ left: `${sliderPos}%` }}
            >
              {/* Hairline */}
              <div className="absolute top-0 bottom-0 -left-[1px] w-[2px] bg-white/80 shadow-[0_0_12px_rgba(0,0,0,0.5)]"></div>

              {/* Centered Circular Handle */}
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-white/20 backdrop-blur-md border border-white/60 shadow-[0_8px_32px_rgba(0,0,0,0.35)] flex items-center justify-center text-white transition-transform duration-200 group-hover:scale-110">
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  {/* Sun Icon */}
                  <svg className="w-3.5 h-3.5 text-amber-300 drop-shadow" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd"/>
                  </svg>
                  <span className="text-white/40">|</span>
                  {/* Moon Icon */}
                  <svg className="w-3.5 h-3.5 text-blue-200 drop-shadow" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z"/>
                  </svg>
                </div>
              </div>
            </div>

            {/* Dynamic Context Pill (Bottom Left) */}
            <div className="absolute bottom-4 sm:bottom-6 left-4 sm:left-6 max-w-[85%] sm:max-w-none pointer-events-auto">
              <div className="inline-flex items-center gap-2.5 px-4 sm:px-5 py-2.5 rounded-full bg-[#181816]/75 backdrop-blur-md border border-white/15 text-white shadow-lg text-[11px] sm:text-xs tracking-wider transition-all duration-300">
                <span className={`w-2 h-2 rounded-full transition-colors duration-300 ${isDayMode ? 'bg-amber-400' : 'bg-blue-400'}`}></span>
                <span className="font-mono text-white/50">{isDayMode ? '01' : '02'} /</span>
                <span className="font-semibold text-white/95">
                  {isDayMode ? 'BIOCLIMATIC DAYLIGHTING' : 'ARCHITECTURAL ILLUMINATION'}
                </span>
                <span className="text-white/40 hidden md:inline">—</span>
                <span className="text-white/80 hidden md:inline">
                  {isDayMode ? 'Floor-to-ceiling thermal glazing' : 'Warm 2700K automated scenes'}
                </span>
              </div>
            </div>

            {/* Quick CTA Button Pill (Bottom Right) */}
            <div className="absolute bottom-4 sm:bottom-6 right-4 sm:right-6 pointer-events-auto">
              <button
                type="button"
                onClick={handleCtaClick}
                className="group inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-[#F4F0EA] hover:bg-white text-[#181816] text-[11px] sm:text-xs font-semibold tracking-wider uppercase transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105 active:scale-95"
              >
                <span>Schedule Private Viewing</span>
                <span className="inline-block transition-transform duration-300 group-hover:translate-x-0.5">→</span>
              </button>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* 3. PART B: 12-COLUMN BENTO SPACE EXPLORER                  */}
        {/* ========================================================= */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* CARD 1: Sanctuary Interiors (5 columns) */}
          <div className="md:col-span-5 group relative rounded-2xl overflow-hidden border border-[#E2DBD0] bg-[#EAE4D9] min-h-[380px] sm:min-h-[440px] flex flex-col justify-end p-6 sm:p-8 transition-shadow duration-500 hover:shadow-xl">
            {/* Background Image with Hover Scale */}
            <div className="absolute inset-0 overflow-hidden">
              <img
                src={interiorImage}
                alt="Sanctuary Interiors - Honed travertine, white oak millwork"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              {/* Subtle architectural gradient for legibility */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#181816]/90 via-[#181816]/30 to-transparent"></div>
            </div>

            {/* Slide-Up Translucent Glass Badge on Hover */}
            <div className="absolute top-6 left-6 right-6 opacity-0 translate-y-3 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500 ease-out pointer-events-none">
              <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white text-[11px] font-medium tracking-wide shadow-md">
                <span>6,400 SQ FT</span>
                <span className="text-white/40">•</span>
                <span>Tier I Residence</span>
                <span className="text-white/40">•</span>
                <span>From $2.85M</span>
              </div>
            </div>

            {/* Bottom Content */}
            <div className="relative z-10 space-y-2 text-white">
              <div className="text-[10px] tracking-[0.2em] font-mono uppercase text-[#C5A880]">01 / INTERIOR CRAFT</div>
              <h3 
                className="text-2xl sm:text-3xl font-normal leading-tight tracking-tight text-white"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Sanctuary Interiors
              </h3>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed max-w-md font-light">
                Honed travertine, white oak millwork & seamless indoor-outdoor flow designed for year-round thermal composure.
              </p>
            </div>
          </div>

          {/* CARD 2: Private Enclaves (4 columns) */}
          <div className="md:col-span-4 group relative rounded-2xl overflow-hidden border border-[#E2DBD0] bg-[#EAE4D9] min-h-[380px] sm:min-h-[440px] flex flex-col justify-end p-6 sm:p-8 transition-shadow duration-500 hover:shadow-xl">
            {/* Background Image with Hover Scale */}
            <div className="absolute inset-0 overflow-hidden">
              <img
                src={aerialImage}
                alt="Private Enclaves - Elevated panoramic plots"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#181816]/90 via-[#181816]/30 to-transparent"></div>
            </div>

            {/* Slide-Up Translucent Glass Badge on Hover */}
            <div className="absolute top-6 left-6 right-6 opacity-0 translate-y-3 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500 ease-out pointer-events-none">
              <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white text-[11px] font-medium tracking-wide shadow-md">
                <span>0.85+ Acres</span>
                <span className="text-white/40">•</span>
                <span>24/7 Monitored</span>
                <span className="text-white/40">•</span>
                <span>Gated Perimeter</span>
              </div>
            </div>

            {/* Bottom Content */}
            <div className="relative z-10 space-y-2 text-white">
              <div className="text-[10px] tracking-[0.2em] font-mono uppercase text-[#C5A880]">02 / MASTER PLAN</div>
              <h3 
                className="text-2xl sm:text-3xl font-normal leading-tight tracking-tight text-white"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Private Enclaves
              </h3>
              <p className="text-xs sm:text-sm text-white/80 leading-relaxed font-light">
                Elevated panoramic plots with 24/7 perimeter intelligence and private estate gates.
              </p>
            </div>
          </div>

          {/* CARD 3: Editorial Metric & Quick Filter Card (3 columns) */}
          <div className="md:col-span-3 rounded-2xl bg-[#181816] text-[#F4F0EA] p-6 sm:p-7 flex flex-col justify-between border border-[#2A2A26] shadow-xl space-y-6">
            
            {/* Top Eyebrow & Brand Pledge */}
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-[10px] tracking-[0.2em] font-mono text-[#C5A880] uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C5A880]"></span>
                03 / MMBM ASSURANCE
              </div>
              <h4 
                className="text-xl sm:text-2xl font-normal leading-snug tracking-tight text-white"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Generational Security & Integrity
              </h4>
            </div>

            {/* Key Trust Metrics */}
            <div className="space-y-4 py-3 border-y border-white/10">
              <div className="flex items-start gap-3">
                <div className="mt-1 w-5 h-5 rounded-full bg-[#C5A880]/20 flex items-center justify-center shrink-0">
                  <svg className="w-3 h-3 text-[#C5A880]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <div className="text-sm font-semibold text-white tracking-wide">100% Verified C-of-O Titles</div>
                  <div className="text-xs text-white/60">Flawless tenure & digital escrow backing</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-1 w-5 h-5 rounded-full bg-[#C5A880]/20 flex items-center justify-center shrink-0">
                  <svg className="w-3 h-3 text-[#C5A880]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div>
                  <div className="text-sm font-semibold text-white tracking-wide">Flexible Milestone Plans</div>
                  <div className="text-xs text-white/60">Structured around construction phase audits</div>
                </div>
              </div>
            </div>

            {/* Interactive Quick Filter Pills */}
            <div className="space-y-2.5">
              <div className="text-[10px] uppercase tracking-[0.2em] font-mono text-white/40">
                Quick Category Filters
              </div>
              <div className="flex flex-wrap gap-2">
                {filterOptions.map((filter) => {
                  const isSelected = activeFilter === filter;
                  return (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => {
                        const next = isSelected ? null : filter;
                        setActiveFilter(next);
                        if (onFilterSelect) onFilterSelect(next);
                      }}
                      className={`text-[11px] px-3.5 py-1.5 rounded-full border transition-all duration-200 font-medium tracking-wide ${
                        isSelected
                          ? 'bg-[#C5A880] text-[#181816] border-[#C5A880] shadow-sm'
                          : 'border-white/20 bg-white/5 text-white/80 hover:bg-white/10 hover:border-white/40'
                      }`}
                    >
                      {filter}
                    </button>
                  );
                })}
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}


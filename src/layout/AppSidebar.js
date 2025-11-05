"use client";
import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";

// Simple icons as SVG components
const DashboardIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
  </svg>
);

const FarmIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
  </svg>
);

const WaterIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
  </svg>
);

const WelfareIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
  </svg>
);

const UsersIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
  </svg>
);

const ImportIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
  </svg>
);

const AuditIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

const ChevronDownIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
  </svg>
);

const DotsIcon = () => (
  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
    <circle cx="12" cy="5" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="12" cy="19" r="2" />
  </svg>
);

const AnalyticsIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
  </svg>
);

// Navigation structure organized by datasets
const navItems = [
  {
    icon: <DashboardIcon />,
    name: "Dashboard",
    path: "/dashboard",
  },
];

const analyticsItems = [
  // Agriculture Analytics
  {
    icon: <FarmIcon />,
    name: "Agriculture SCP",
    path: "/dashboard/analytics/agriculture-scp",
  },
  {
    icon: <FarmIcon />,
    name: "Agriculture TSP",
    path: "/dashboard/analytics/agriculture-tsp",
  },
  {
    icon: <FarmIcon />,
    name: "Agriculture OTSP",
    path: "/dashboard/analytics/agriculture-otsp",
  },
  // Water Analytics
  {
    icon: <WaterIcon />,
    name: "Water JJM",
    path: "/dashboard/analytics/water-jjm",
  },
  {
    icon: <WaterIcon />,
    name: "Water JJM-B",
    path: "/dashboard/analytics/water-jjm-b",
  },
  {
    icon: <WaterIcon />,
    name: "Water TCL Testing",
    path: "/dashboard/analytics/water-tcl-testing",
  },
  {
    icon: <WaterIcon />,
    name: "Water Biological",
    path: "/dashboard/analytics/water-biological",
  },
  // Social Welfare Analytics
  {
    icon: <WelfareIcon />,
    name: "Social Disability",
    path: "/dashboard/analytics/social-disability",
  },
  {
    icon: <WelfareIcon />,
    name: "Social Settlement",
    path: "/dashboard/analytics/social-settlement",
  },
];

const agricultureItems = [
  {
    icon: <FarmIcon />,
    name: "SCP Subsidies",
    path: "/dashboard/farmers",
  },
  {
    icon: <FarmIcon />,
    name: "TSP Subsidies",
    path: "/dashboard/farmers-tsp",
  },
  {
    icon: <FarmIcon />,
    name: "OTSP Subsidies",
    path: "/dashboard/farmers-otsp",
  },
];

const waterQualityItems = [
  {
    icon: <WaterIcon />,
    name: "JJM Schemes",
    path: "/dashboard/water-quality",
  },
  {
    icon: <WaterIcon />,
    name: "TCL Reports",
    path: "/dashboard/water-tcl",
  },
  {
    icon: <WaterIcon />,
    name: "Water Supply",
    path: "/dashboard/water-supply",
  },
];

const socialWelfareItems = [
  {
    icon: <WelfareIcon />,
    name: "Housing Scheme",
    path: "/dashboard/social-welfare",
  },
  {
    icon: <WelfareIcon />,
    name: "Welfare Programs",
    path: "/dashboard/social-welfare-2",
  },
];

const othersItems = [
  {
    icon: <UsersIcon />,
    name: "Users",
    path: "/dashboard/users",
  },
  {
    icon: <ImportIcon />,
    name: "Import Data",
    path: "/dashboard/import",
  },
  {
    icon: <AuditIcon />,
    name: "Audit Logs",
    path: "/dashboard/audit",
  },
];

const AppSidebar = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const pathname = usePathname();

  const isActive = useCallback((path) => pathname === path || pathname.startsWith(path + '/'), [pathname]);

  return (
    <aside
      className={`fixed flex flex-col top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen transition-all duration-300 ease-in-out z-[999] border-r border-gray-200 
        ${isExpanded || isMobileOpen ? "w-[290px]" : isHovered ? "w-[290px]" : "w-[90px]"}
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={`pt-24 pb-8 flex ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}>
        <Link href="/dashboard">
          {isExpanded || isHovered || isMobileOpen ? (
            <span className="text-xl font-bold text-brand-500 dark:text-brand-400">Zilla Dashboard</span>
          ) : (
            <span className="text-2xl font-bold text-brand-500 dark:text-brand-400">Z</span>
          )}
        </Link>
      </div>

      <div className="flex flex-col overflow-y-auto duration-300 ease-linear flex-1 scrollbar-hide">
        <nav className="mb-6 flex-1">
          {/* Main Menu */}
          <div className="flex flex-col gap-4 mb-8">
            <h2 className={`mb-2 text-xs uppercase flex leading-[20px] text-gray-400 ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}>
              {isExpanded || isHovered || isMobileOpen ? "Main" : <DotsIcon />}
            </h2>
            <ul className="flex flex-col gap-2">
              {navItems.map((nav) => (
                <li key={nav.name}>
                  <Link
                    href={nav.path}
                    className={`menu-item group ${isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"} ${
                      !isExpanded && !isHovered ? "lg:justify-center" : "lg:justify-start"
                    }`}
                  >
                    <span className={`${isActive(nav.path) ? "menu-item-icon-active" : "menu-item-icon-inactive"}`}>
                      {nav.icon}
                    </span>
                    {(isExpanded || isHovered || isMobileOpen) && <span className="menu-item-text">{nav.name}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Analytics Section */}
          <div className="flex flex-col gap-4 mb-8">
            <h2 className={`mb-2 text-xs uppercase flex leading-[20px] text-gray-400 ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}>
              {isExpanded || isHovered || isMobileOpen ? "Analytics" : <DotsIcon />}
            </h2>
            <ul className="flex flex-col gap-2">
              {analyticsItems.map((nav) => (
                <li key={nav.name}>
                  <Link
                    href={nav.path}
                    className={`menu-item group ${isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"} ${
                      !isExpanded && !isHovered ? "lg:justify-center" : "lg:justify-start"
                    }`}
                  >
                    <span className={`${isActive(nav.path) ? "menu-item-icon-active" : "menu-item-icon-inactive"}`}>
                      {nav.icon}
                    </span>
                    {(isExpanded || isHovered || isMobileOpen) && <span className="menu-item-text">{nav.name}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Agriculture Section */}
          <div className="flex flex-col gap-4 mb-8">
            <h2 className={`mb-2 text-xs uppercase flex leading-[20px] text-gray-400 ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}>
              {isExpanded || isHovered || isMobileOpen ? "Agriculture" : <DotsIcon />}
            </h2>
            <ul className="flex flex-col gap-2">
              {agricultureItems.map((nav) => (
                <li key={nav.name}>
                  <Link
                    href={nav.path}
                    className={`menu-item group ${isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"} ${
                      !isExpanded && !isHovered ? "lg:justify-center" : "lg:justify-start"
                    }`}
                  >
                    <span className={`${isActive(nav.path) ? "menu-item-icon-active" : "menu-item-icon-inactive"}`}>
                      {nav.icon}
                    </span>
                    {(isExpanded || isHovered || isMobileOpen) && <span className="menu-item-text">{nav.name}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Water Quality Section */}
          <div className="flex flex-col gap-4 mb-8">
            <h2 className={`mb-2 text-xs uppercase flex leading-[20px] text-gray-400 ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}>
              {isExpanded || isHovered || isMobileOpen ? "Water Quality" : <DotsIcon />}
            </h2>
            <ul className="flex flex-col gap-2">
              {waterQualityItems.map((nav) => (
                <li key={nav.name}>
                  <Link
                    href={nav.path}
                    className={`menu-item group ${isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"} ${
                      !isExpanded && !isHovered ? "lg:justify-center" : "lg:justify-start"
                    }`}
                  >
                    <span className={`${isActive(nav.path) ? "menu-item-icon-active" : "menu-item-icon-inactive"}`}>
                      {nav.icon}
                    </span>
                    {(isExpanded || isHovered || isMobileOpen) && <span className="menu-item-text">{nav.name}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Social Welfare Section */}
          <div className="flex flex-col gap-4 mb-8">
            <h2 className={`mb-2 text-xs uppercase flex leading-[20px] text-gray-400 ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}>
              {isExpanded || isHovered || isMobileOpen ? "Social Welfare" : <DotsIcon />}
            </h2>
            <ul className="flex flex-col gap-2">
              {socialWelfareItems.map((nav) => (
                <li key={nav.name}>
                  <Link
                    href={nav.path}
                    className={`menu-item group ${isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"} ${
                      !isExpanded && !isHovered ? "lg:justify-center" : "lg:justify-start"
                    }`}
                  >
                    <span className={`${isActive(nav.path) ? "menu-item-icon-active" : "menu-item-icon-inactive"}`}>
                      {nav.icon}
                    </span>
                    {(isExpanded || isHovered || isMobileOpen) && <span className="menu-item-text">{nav.name}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Others Section */}
          <div className="flex flex-col gap-4">
            <h2 className={`mb-2 text-xs uppercase flex leading-[20px] text-gray-400 ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}>
              {isExpanded || isHovered || isMobileOpen ? "System" : <DotsIcon />}
            </h2>
            <ul className="flex flex-col gap-2">
              {othersItems.map((nav) => (
                <li key={nav.name}>
                  <Link
                    href={nav.path}
                    className={`menu-item group ${isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"} ${
                      !isExpanded && !isHovered ? "lg:justify-center" : "lg:justify-start"
                    }`}
                  >
                    <span className={`${isActive(nav.path) ? "menu-item-icon-active" : "menu-item-icon-inactive"}`}>
                      {nav.icon}
                    </span>
                    {(isExpanded || isHovered || isMobileOpen) && <span className="menu-item-text">{nav.name}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;

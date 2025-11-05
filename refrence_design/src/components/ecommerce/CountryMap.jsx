import React from "react";
import dynamic from "next/dynamic";
import { worldMill } from "@react-jvectormap/world";

// dynamically import VectorMap so it doesn't run on the server
const VectorMap = dynamic(
  () => import("@react-jvectormap/core").then((mod) => mod.VectorMap),
  { ssr: false }
);

/**
 * CountryMap
 * @param {{ mapColor?: string, height?: string | number }} props
 */
const CountryMap = ({ mapColor = "#D0D5DD", height = 400 }) => {
  const markers = [
    {
      latLng: [37.2580397, -104.657039],
      name: "United States",
      style: {
        fill: "#465FFF",
        borderWidth: 1,
        borderColor: "white",
        stroke: "#383f47",
      },
    },
    {
      latLng: [20.7504374, 73.7276105],
      name: "India",
      style: { fill: "#465FFF", borderWidth: 1, borderColor: "white" },
    },
    {
      latLng: [53.613, -1.6368],
      name: "United Kingdom",
      style: { fill: "#465FFF", borderWidth: 1, borderColor: "white" },
    },
    {
      latLng: [-25.0304388, 115.2092761],
      name: "Australia (coords used in original)",
      style: {
        fill: "#465FFF",
        borderWidth: 1,
        borderColor: "white",
        strokeOpacity: 0,
      },
    },
  ];

  return (
    <div style={{ width: "100%", height }}>
      <VectorMap
        map={worldMill}
        backgroundColor="transparent"
        containerStyle={{
          width: "100%",
          height: "100%",
        }}
        // marker style for all markers
        markerStyle={{
          initial: {
            fill: "#465FFF",
            r: 4, // marker radius
          },
          hover: {
            stroke: "#fff",
            r: 6,
            cursor: "pointer",
          },
          selected: {
            fill: "#2331FF",
          },
        }}
        markersSelectable={true}
        markers={markers}
        zoomOnScroll={false}
        zoomMax={12}
        zoomMin={1}
        zoomAnimate={true}
        zoomStep={1.5}
        regionStyle={{
          initial: {
            fill: mapColor,
            fillOpacity: 1,
            fontFamily: "Outfit, sans-serif",
            stroke: "none",
            strokeWidth: 0,
            strokeOpacity: 0,
          },
          hover: {
            fillOpacity: 0.7,
            cursor: "pointer",
            fill: "#465fff",
            stroke: "none",
          },
          selected: {
            fill: "#465FFF",
          },
        }}
        regionLabelStyle={{
          initial: {
            fill: "#35373e",
            fontWeight: 500,
            fontSize: "13px",
            stroke: "none",
          },
        }}
      />
    </div>
  );
};

export default CountryMap;

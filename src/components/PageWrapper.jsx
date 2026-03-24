// src/components/PageWrapper.jsx
// Reusable wrapper component that handles navbar offset
import React from "react";

export default function PageWrapper({ children, className = "", noPadding = false }) {
    return (
        <div className={`min-h-screen ${noPadding ? "" : "pt-16"} ${className}`}>
            {children}
        </div>
    );
}

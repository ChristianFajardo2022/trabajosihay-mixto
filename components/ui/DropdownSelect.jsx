// components/ui/DropdownSelect.jsx
"use client";
import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

export function DropdownSelect({
  options = [],
  value,
  onChange,
  placeholder = "Seleccionar...",
  className = "",
  disabled = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef(null);

  // Cerrar dropdown al hacer click fuera
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm("");
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find((option) => option.value === value);

  const filteredOptions = options.filter((option) =>
    option.label.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelect = (optionValue) => {
    onChange?.(optionValue);
    setIsOpen(false);
    setSearchTerm("");
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Campo principal */}
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`
          w-full px-3 py-1.5  border border-foregroundLigth/20 text-foregroundLigth/20 text-left rounded-full focus:outline-none focus:ring-1 focus:ring-foregroundLigth/50 focus:border-foregroundLigth/50 hover:border-foregroundLigth/40 transition-all duration-200 ${
            disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
          } ${
          isOpen
            ? "ring-1 ring-foregroundLigth/50 border-foregroundLigth/60"
            : ""
        }`}
      >
        <span
          className={
            selectedOption
              ? "text-foregroundLigth/40"
              : "text-foregroundLigth/20"
          }
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>

        <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
          <ChevronDown
            className={`h-4 w-4 text-foregroundLigth/40 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div
          className="
          absolute z-50 w-full mt-1 bg-backgroundLigth border border-foregroundLigth/20 rounded-lg shadow-xl max-h-60 overflow-hidden"
        >
          {/* Campo de búsqueda (opcional) */}
          {options.length > 5 && (
            <div className="p-2 border-b border-foregroundLigth/50">
              <input
                type="text"
                placeholder="Buscar..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-2 py-1 border border-foregroundLigth/50 text-foregroundLigth/80 text-xs rounded focus:outline-none focus:ring-1 focus:foregroundLigth/40"
              />
            </div>
          )}

          {/* Lista de opciones */}
          <div className="max-h-48 overflow-y-auto">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-2 text-sm text-foregroundLigth/40">
                No se encontraron opciones
              </div>
            ) : (
              filteredOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleSelect(option.value)}
                  className={`w-full px-3 py-2 text-left text-xs hover:bg-foregroundLigth/10 transition-colors duration-200 flex items-center justify-between ${
                    value === option.value
                      ? "bg-foregroundLigth/20 text-foregroundLigth"
                      : "text-foregroundLigth"
                  }`}
                >
                  <span>{option.label}</span>
                  {value === option.value && (
                    <Check className="h-4 w-4 text-ancla" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default DropdownSelect;

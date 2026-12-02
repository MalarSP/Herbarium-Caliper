(function (global) {
  "use strict";

  const HC = (global.HerbariumCaliper = global.HerbariumCaliper || {});

  /**
   * Botanical specimen catalog used across conservatory levels.
   * Each specimen defines an exact width range (mm), visual morphology,
   * and educational herbarium classification.
   */
  const SPECIMEN_SPECIES = [
    {
      id: "fern_pinna",
      name: "Maidenhair Pinna",
      latin: "Adiantum capillus-veneris",
      shape: "fern",
      classTag: "SLENDER",
      minMm: 9.5,
      maxMm: 14.5,
      lengthMm: 34,
      color: "#73d68b",
      veinColor: "#317a47",
      note: "Fine pinnate frond segment; requires tight jaw alignment."
    },
    {
      id: "maple_samara",
      name: "Silver Samara Wing",
      latin: "Acer saccharinum",
      shape: "samara",
      classTag: "SLENDER",
      minMm: 12.0,
      maxMm: 17.5,
      lengthMm: 44,
      color: "#d9b46c",
      veinColor: "#8a662b",
      note: "Aerodynamic seed wing; asymmetric rib width."
    },
    {
      id: "ginkgo_fan",
      name: "Ginkgo Biloba Fan",
      latin: "Ginkgo biloba",
      shape: "ginkgo",
      classTag: "MEDIAN",
      minMm: 18.0,
      maxMm: 26.5,
      lengthMm: 36,
      color: "#e6c95c",
      veinColor: "#9c7e22",
      note: "Dichotomous fan venation; measure across broadest margin."
    },
    {
      id: "orchid_labellum",
      name: "Slipper Labellum",
      latin: "Paphiopedilum insigne",
      shape: "orchid",
      classTag: "MEDIAN",
      minMm: 21.0,
      maxMm: 29.0,
      lengthMm: 38,
      color: "#e087b5",
      veinColor: "#8a3763",
      note: "Pressed orchid petal; delicate margins bruise if jammed."
    },
    {
      id: "cedar_scale",
      name: "Atlas Cedar Bract",
      latin: "Cedrus atlantica",
      shape: "cedar",
      classTag: "BROAD",
      minMm: 27.5,
      maxMm: 35.0,
      lengthMm: 32,
      color: "#8eb88a",
      veinColor: "#466e43",
      note: "Woody pressed cone scale; wide caliper clearance required."
    },
    {
      id: "lotus_sepal",
      name: "Sacred Lotus Sepal",
      latin: "Nelumbo nucifera",
      shape: "lotus",
      classTag: "BROAD",
      minMm: 31.0,
      maxMm: 39.5,
      lengthMm: 46,
      color: "#f2a799",
      veinColor: "#a65448",
      note: "Broad aquatic sepal; high hydraulic drag in flood currents."
    }
  ];

  function roundHalfMm(value) {
    return Math.round(value * 2) / 2;
  }

  function pickSpeciesByPool(poolIds, rng) {
    const rand = typeof rng === "function" ? rng : Math.random;
    const candidates =
      poolIds && poolIds.length
        ? SPECIMEN_SPECIES.filter((s) => poolIds.includes(s.id))
        : SPECIMEN_SPECIES;
    const idx = Math.floor(rand() * candidates.length);
    return candidates[idx] || SPECIMEN_SPECIES[0];
  }

  function createSpecimenData(options) {
    const opts = options || {};
    const rand = typeof opts.rng === "function" ? opts.rng : Math.random;
    const species = opts.species || pickSpeciesByPool(opts.poolIds, rand);
    const rawMm =
      typeof opts.widthMm === "number"
        ? opts.widthMm
        : species.minMm + rand() * (species.maxMm - species.minMm);
    const widthMm = roundHalfMm(rawMm);

    return {
      speciesId: species.id,
      name: species.name,
      latin: species.latin,
      shape: species.shape,
      classTag: species.classTag,
      widthMm: widthMm,
      lengthMm: species.lengthMm,
      color: species.color,
      veinColor: species.veinColor,
      note: species.note
    };
  }

  HC.SPECIMENS = {
    CATALOG: SPECIMEN_SPECIES,
    roundHalfMm: roundHalfMm,
    pickSpeciesByPool: pickSpeciesByPool,
    createSpecimenData: createSpecimenData
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = HC.SPECIMENS;
  }
})(typeof window !== "undefined" ? window : globalThis);

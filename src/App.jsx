import { useEffect, useMemo, useRef, useState } from "react";
import "./index.css";

const LEVELS = [
  {
    id: 1,
    name: "Nivel 1",
    range: "0 - 500 pts",
    min: 0,
    max: 500,
    description: "Nivel de entrada al programa.",
  },
  {
    id: 2,
    name: "Nivel 2",
    range: "500 - 1499 pts",
    min: 500,
    max: 1499,
    description: "Acceso a mejores recompensas y beneficios diferenciales.",
  },
  {
    id: 3,
    name: "Nivel 3",
    range: "1500 - 2999 pts",
    min: 1500,
    max: 2999,
    description:
      "Máximo nivel de beneficios, experiencias y condiciones preferenciales.",
  },
];

const MONEY_STEP_AHORRO = 100000;
const MONEY_STEP_CONSUMO = 10000;
const AHORRO_DAILY_CAP = 90;
const DIAS_HABILES_CAP = 31;
const MANTENER_CAP = 410;
const PUNTOS_ALTA_TARJETA = 50;

const REWARDS_URL = "https://www.macro.com.ar/cadapasocuenta";

const SAVINGS_BENEFITS = [
  {
    id: "gastronomia",
    name: "Gastronomía 🍽️",
    levels: {
      1: { calculable: true, percent: 0.3, cap: 30000 },
      2: { calculable: true, percent: 0.3, cap: 60000 },
      3: { calculable: true, percent: 0.3, cap: 120000 },
    },
  },
  {
    id: "supermercados",
    name: "Supermercados 🛒",
    levels: {
      1: { calculable: false, percent: 0, cap: 0 },
      2: { calculable: true, percent: 0.3, cap: 40000 },
      3: { calculable: true, percent: 0.3, cap: 80000 },
    },
  },
  {
    id: "combustible",
    name: "Combustible YPF ⛽️",
    levels: {
      1: { calculable: true, percent: 0.3, cap: 20000 },
      2: { calculable: true, percent: 0.3, cap: 30000 },
      3: { calculable: true, percent: 0.3, cap: 60000 },
    },
  },
  {
    id: "indumentaria",
    name: "Indumentaria 🛍️",
    levels: {
      1: { calculable: false, percent: 0, cap: 0 },
      2: { calculable: false, percent: 0, cap: 0 },
      3: { calculable: true, percent: 0.3, cap: null },
    },
  },
  {
    id: "turismo",
    name: "Turismo 🌎",
    levels: {
      1: { calculable: false, percent: 0, cap: 0 },
      2: { calculable: false, percent: 0, cap: 0 },
      3: { calculable: true, percent: 0.3, cap: 300000 },
    },
  },
  {
    id: "tienda-macro",
    name: "Tienda Macro 💻",
    levels: {
      1: { calculable: false, percent: 0, cap: 0 },
      2: { calculable: true, percent: 0.3, cap: 50000 },
      3: { calculable: true, percent: 0.3, cap: 100000 },
    },
  },
  {
    id: "cine",
    name: "Cine 🍿",
    levels: {
      1: { calculable: false, percent: 0, cap: 0 },
      2: { calculable: false, percent: 0, cap: 0 },
      3: { calculable: true, percent: 0.3, cap: null },
    },
  },
  {
    id: "gastronomia-espectaculos",
    name: "Gastronomía y merchandising en espectáculos 🎭",
    levels: {
      1: { calculable: true, percent: 0.3, cap: 30000 },
      2: { calculable: true, percent: 0.3, cap: 60000 },
      3: { calculable: true, percent: 0.3, cap: 120000 },
    },
  },
];

const LEVEL_3_INFO_BENEFITS = [
  {
    id: "plazo-fijo",
    title: "Plazo Fijo",
    icon: "📈",
    text: "Activá el nivel más alto para tu Plazo Fijo. Accedé a una tasa superadora a través de los canales digitales.",
  },
  {
    id: "prestamos",
    title: "Préstamos",
    icon: "💳",
    text: "Préstamos Personales con tasa personalizada y especial.",
  },
];

const roundMoney = (value) => {
  return Math.round(Math.max(0, Number(value) || 0));
};

const formatNumber = (value) =>
  new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 0,
  }).format(roundMoney(value));

const formatMoney = (value) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(roundMoney(value));

const formatInputAmount = (value) => {
  const cleanValue = String(value || "").replace(/\D/g, "");
  if (!cleanValue) return "";
  return new Intl.NumberFormat("es-AR").format(Number(cleanValue));
};

const parseAmount = (value) => {
  return Number(String(value || "").replace(/\D/g, "")) || 0;
};

const clampCount = (value) => {
  const parsedValue = Number(value) || 0;
  return Math.min(Math.max(parsedValue, 0), 5);
};

const clampBusinessDays = (value) => {
  const parsedValue = Number(value) || 0;
  return Math.min(Math.max(parsedValue, 0), DIAS_HABILES_CAP);
};

const normalizeProductCount = (value) => {
  const cleanValue = String(value || "").replace(/\D/g, "");
  if (cleanValue === "") return "";
  return String(Math.min(Number(cleanValue), 5));
};

const normalizeUnlimitedCount = (value) => {
  const cleanValue = String(value || "").replace(/\D/g, "");
  if (cleanValue === "") return 0;
  return Number(cleanValue);
};

const normalizeBusinessDays = (value) => {
  const cleanValue = String(value || "").replace(/\D/g, "");
  if (cleanValue === "") return "";
  return String(Math.min(Number(cleanValue), DIAS_HABILES_CAP));
};

const getSavingValue = (benefit, levelId, item) => {
  const levelConfig = benefit.levels[levelId];
  const consumption = parseAmount(item?.consumption || "");

  if (!levelConfig?.calculable) {
    return {
      benefitId: benefit.id,
      benefitName: benefit.name,
      consumption,
      finalSaving: 0,
      eligible: false,
      cap: levelConfig?.cap,
      percent: levelConfig?.percent || 0,
    };
  }

  const grossSaving = consumption * levelConfig.percent;
  const cappedSaving =
    levelConfig.cap === null ? grossSaving : Math.min(grossSaving, levelConfig.cap);

  const finalSaving = roundMoney(cappedSaving);

  return {
    benefitId: benefit.id,
    benefitName: benefit.name,
    consumption,
    finalSaving,
    eligible: true,
    cap: levelConfig.cap,
    percent: levelConfig.percent,
  };
};

function AnimatedMoney({ value }) {
  const normalizedValue = roundMoney(value);
  const [displayValue, setDisplayValue] = useState(normalizedValue);
  const previousValue = useRef(normalizedValue);

  useEffect(() => {
    const startValue = roundMoney(previousValue.current);
    const endValue = roundMoney(value);

    if (startValue === endValue) {
      setDisplayValue(endValue);
      return;
    }

    let animationFrame;
    const duration = 850;
    const startTime = performance.now();

    const easeOutCubic = (progress) => 1 - Math.pow(1 - progress, 3);

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutCubic(progress);
      const currentValue = startValue + (endValue - startValue) * easedProgress;

      setDisplayValue(roundMoney(currentValue));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      } else {
        previousValue.current = endValue;
        setDisplayValue(endValue);
      }
    };

    animationFrame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrame);
  }, [value]);

  return (
    <strong className={`casino-money ${normalizedValue > 0 ? "is-winning" : ""}`}>
      <span className="casino-symbol">$</span>
      <span className="casino-value">{formatNumber(displayValue)}</span>
    </strong>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState("niveles");

  const [mantener, setMantener] = useState({
    clienteSelecta: true,
    sueldo: false,
    prestamos: 0,
    debitos: 0,
    seguros: 0,
  });

  const [solicitar, setSolicitar] = useState({
    clienteSelecta: false,
    altaSueldo: false,
    altaTarjetaCantidad: 0,
    seguroHogar: false,
    seguroAutomotor: false,
  });

  const [ahorroPesificado, setAhorroPesificado] = useState("");
  const [diasHabilesAhorro, setDiasHabilesAhorro] = useState("");
  const [consumoMensual, setConsumoMensual] = useState("");

  const [savingsLevelMode, setSavingsLevelMode] = useState("calculado");
  const [selectedSavings, setSelectedSavings] = useState({
    gastronomia: {
      enabled: true,
      consumption: "",
    },
  });

  const ahorroNumber = parseAmount(ahorroPesificado);
  const diasHabilesNumber = clampBusinessDays(diasHabilesAhorro);
  const consumoNumber = parseAmount(consumoMensual);
  const altaTarjetaCantidad = Math.max(
    0,
    Number(solicitar.altaTarjetaCantidad) || 0
  );

  const puntosMantener = useMemo(() => {
    const clienteSelecta = mantener.clienteSelecta ? 10 : 0;
    const sueldo = mantener.sueldo ? 100 : 0;
    const prestamos = clampCount(mantener.prestamos) * 25;
    const debitos = clampCount(mantener.debitos) * 10;
    const seguros = clampCount(mantener.seguros) * 25;

    return Math.min(
      clienteSelecta + sueldo + prestamos + debitos + seguros,
      MANTENER_CAP
    );
  }, [mantener]);

  const puntosSolicitar = useMemo(() => {
    return (
      (solicitar.clienteSelecta ? 100 : 0) +
      (solicitar.altaSueldo ? 200 : 0) +
      altaTarjetaCantidad * PUNTOS_ALTA_TARJETA +
      (solicitar.seguroHogar ? 100 : 0) +
      (solicitar.seguroAutomotor ? 100 : 0)
    );
  }, [solicitar, altaTarjetaCantidad]);

  const puntosAhorroDiarios = useMemo(() => {
    const puntos = Math.floor(ahorroNumber / MONEY_STEP_AHORRO);
    return Math.min(puntos, AHORRO_DAILY_CAP);
  }, [ahorroNumber]);

  const puntosAhorro = useMemo(() => {
    return puntosAhorroDiarios * diasHabilesNumber;
  }, [puntosAhorroDiarios, diasHabilesNumber]);

  const puntosConsumo = useMemo(() => {
    return Math.floor(consumoNumber / MONEY_STEP_CONSUMO);
  }, [consumoNumber]);

  const totalPuntos =
    puntosMantener + puntosSolicitar + puntosAhorro + puntosConsumo;

  const nivelActual = useMemo(() => {
    if (totalPuntos >= 1500) return LEVELS[2];
    if (totalPuntos >= 500) return LEVELS[1];
    return LEVELS[0];
  }, [totalPuntos]);

  const simulatedSavingsLevel = useMemo(() => {
    if (savingsLevelMode === "calculado") return nivelActual;
    return LEVELS.find((level) => level.id === Number(savingsLevelMode)) || nivelActual;
  }, [savingsLevelMode, nivelActual]);

  const proximoNivel = useMemo(() => {
    if (totalPuntos < 500) return LEVELS[1];
    if (totalPuntos < 1500) return LEVELS[2];
    return null;
  }, [totalPuntos]);

  const puntosFaltantes = proximoNivel ? proximoNivel.min - totalPuntos : 0;
  const progresoNivel3 = Math.min((totalPuntos / 1500) * 100, 100);
  const mantenerCompletado = puntosMantener >= MANTENER_CAP;
  const ahorroCompletado =
    puntosAhorroDiarios >= AHORRO_DAILY_CAP &&
    diasHabilesNumber >= DIAS_HABILES_CAP;

  const availableSavingsBenefits = useMemo(() => {
    return SAVINGS_BENEFITS.filter(
      (benefit) => benefit.levels[simulatedSavingsLevel.id]?.calculable
    );
  }, [simulatedSavingsLevel.id]);

  const selectedCalculations = useMemo(() => {
    return availableSavingsBenefits
      .filter((benefit) => selectedSavings[benefit.id]?.enabled)
      .map((benefit) =>
        getSavingValue(
          benefit,
          simulatedSavingsLevel.id,
          selectedSavings[benefit.id]
        )
      );
  }, [availableSavingsBenefits, simulatedSavingsLevel.id, selectedSavings]);

  const totalEstimatedSaving = useMemo(() => {
    return selectedCalculations.reduce(
      (acc, calculation) => acc + roundMoney(calculation.finalSaving),
      0
    );
  }, [selectedCalculations]);

  const totalEstimatedConsumption = useMemo(() => {
    return selectedCalculations.reduce(
      (acc, calculation) => acc + roundMoney(calculation.consumption),
      0
    );
  }, [selectedCalculations]);

  const updateSavingItem = (benefit, value) => {
    setSelectedSavings((prev) => {
      const currentItem = prev[benefit.id] || {
        enabled: false,
        consumption: "",
      };

      return {
        ...prev,
        [benefit.id]: {
          ...currentItem,
          consumption: value,
        },
      };
    });
  };

  const toggleSavingBenefit = (benefit) => {
    setSelectedSavings((prev) => {
      const currentItem = prev[benefit.id] || {
        enabled: false,
        consumption: "",
      };

      return {
        ...prev,
        [benefit.id]: {
          ...currentItem,
          enabled: !currentItem.enabled,
        },
      };
    });
  };

  const resetSavingsCalculator = () => {
    setSavingsLevelMode("calculado");
    setSelectedSavings({
      gastronomia: {
        enabled: true,
        consumption: "",
      },
    });
  };

  const sumarTarjeta = () => {
    setSolicitar({
      ...solicitar,
      altaTarjetaCantidad: altaTarjetaCantidad + 1,
    });
  };

  const restarTarjeta = () => {
    setSolicitar({
      ...solicitar,
      altaTarjetaCantidad: Math.max(altaTarjetaCantidad - 1, 0),
    });
  };

  const pma = useMemo(() => {
    if (!proximoNivel) {
      return {
        meta: "Mantener nivel",
        title: "Sostener la principalidad del cliente",
        points: 0,
        action:
          "El cliente ya alcanzó el máximo nivel. La prioridad comercial es sostener saldos, inversiones, consumos y productos activos para conservar sus recompensas.",
      };
    }

    const candidates = [];

    const addCandidate = (candidate) => {
      if (candidate.points > 0) {
        candidates.push(candidate);
      }
    };

    if (!ahorroCompletado) {
      const puntosDiariosDisponibles = AHORRO_DAILY_CAP - puntosAhorroDiarios;
      const diasDisponibles = DIAS_HABILES_CAP - diasHabilesNumber;

      if (puntosDiariosDisponibles > 0) {
        const puntosAUsar = Math.min(
          puntosFaltantes,
          puntosDiariosDisponibles * Math.max(diasHabilesNumber, 1)
        );

        const puntosDiariosNecesarios = Math.ceil(
          puntosAUsar / Math.max(diasHabilesNumber, 1)
        );

        const montoNecesario = puntosDiariosNecesarios * MONEY_STEP_AHORRO;

        addCandidate({
          meta: "Ahorrar e invertir",
          title: "Potenciar saldo vista o inversiones",
          points: puntosAUsar,
          priority: 1,
          action: `El cliente puede acercarse al próximo nivel incrementando aproximadamente ${formatMoney(
            montoNecesario
          )} de volumen diario en saldo vista, plazo fijo o FCI. Esta meta suma hasta 90 puntos diarios y se multiplica por los días del mes cargados.`,
        });
      }

      if (ahorroNumber === 0) {
        addCandidate({
          meta: "Ahorrar e invertir",
          title: "Activar el hábito de ahorro e inversión",
          points: Math.min(AHORRO_DAILY_CAP, puntosFaltantes),
          priority: 2,
          action:
            "El cliente todavía no registra volumen en ahorro o inversión. Una buena acción comercial es proponerle comenzar con saldo vista, plazo fijo o FCI para sumar puntos diarios durante el mes.",
        });
      }

      if (puntosAhorroDiarios >= AHORRO_DAILY_CAP && diasDisponibles > 0) {
        const puntosPorDiasAdicionales = Math.min(
          puntosFaltantes,
          AHORRO_DAILY_CAP * diasDisponibles
        );

        const diasNecesarios = Math.ceil(
          puntosPorDiasAdicionales / AHORRO_DAILY_CAP
        );

        addCandidate({
          meta: "Ahorrar e invertir",
          title: "Sostener el saldo más días del mes",
          points: puntosPorDiasAdicionales,
          priority: 1,
          action: `El cliente ya alcanzó el tope diario de 90 puntos. La oportunidad es sostener ese volumen por más días del mes: con ${diasNecesarios} día/s adicional/es podría sumar hasta ${formatNumber(
            puntosPorDiasAdicionales
          )} puntos más.`,
        });
      }

      if (
        ahorroNumber > 0 &&
        puntosAhorroDiarios < AHORRO_DAILY_CAP &&
        diasHabilesNumber > 0
      ) {
        const puntosSugeridos = Math.min(
          puntosFaltantes,
          (AHORRO_DAILY_CAP - puntosAhorroDiarios) * diasHabilesNumber
        );

        addCandidate({
          meta: "Ahorrar e invertir",
          title: "Maximizar la meta financiera mensual",
          points: puntosSugeridos,
          priority: 2,
          action: `El cliente ya tiene volumen financiero, pero aún puede mejorar su puntaje diario. Si incrementa saldo vista o inversiones, puede sumar hasta ${formatNumber(
            puntosSugeridos
          )} puntos adicionales considerando los días del mes cargados.`,
        });
      }
    }

    if (!mantener.clienteSelecta) {
      addCandidate({
        meta: "Mantener tus productos",
        title: "Regularizar condición Selecta",
        points: 10,
        priority: 5,
        action:
          "Validar que el cliente cuente con Servicio Macro Selecta activo para sumar 10 puntos.",
      });
    }

    if (!solicitar.clienteSelecta) {
      addCandidate({
        meta: "Solicitar productos",
        title: "Alta de Cliente Macro Selecta",
        points: 100,
        priority: 2,
        action:
          "Recomendar el alta como Cliente Macro Selecta. Es una acción relevante porque suma 100 puntos en el mes.",
      });
    }

    if (!mantener.sueldo && !solicitar.altaSueldo) {
      addCandidate({
        meta: "Solicitar productos",
        title: "Alta de acreditación de sueldo/haberes",
        points: 200,
        priority: 2,
        action:
          "Recomendar el alta de acreditación de sueldo/haberes. Es una acción de alto impacto porque suma 200 puntos en el mes.",
      });
    }

    if (!solicitar.seguroHogar) {
      addCandidate({
        meta: "Solicitar productos",
        title: "Alta de Seguro Hogar",
        points: 100,
        priority: 3,
        action:
          "Ofrecer Seguro Hogar si el cliente aún no lo tiene. Suma 100 puntos y puede acelerar el salto de nivel.",
      });
    }

    if (!solicitar.seguroAutomotor) {
      addCandidate({
        meta: "Solicitar productos",
        title: "Alta de Seguro automotor",
        points: 100,
        priority: 3,
        action:
          "Ofrecer Seguro automotor si el cliente aún no lo tiene. Suma 100 puntos y puede acelerar el salto de nivel.",
      });
    }

    if (altaTarjetaCantidad === 0) {
      addCandidate({
        meta: "Solicitar productos",
        title: "Alta de Tarjeta de Crédito",
        points: 50,
        priority: 4,
        action:
          "Ofrecer alta de Tarjeta de Crédito titular y/o adicional si todavía no fue realizada. Cada nueva tarjeta suma 50 puntos, sin tope mensual.",
      });
    }

    const debitosActuales = clampCount(mantener.debitos);
    if (debitosActuales < 5 && !mantenerCompletado) {
      addCandidate({
        meta: "Mantener tus productos",
        title: "Adherir débitos automáticos",
        points: 10,
        priority: 4,
        action:
          "Recomendar adhesión de débitos automáticos. Cada débito suma 10 puntos, con tope de 5.",
      });
    }

    const segurosActuales = clampCount(mantener.seguros);
    if (segurosActuales < 5 && !mantenerCompletado) {
      addCandidate({
        meta: "Mantener tus productos",
        title: "Sumar seguros activos",
        points: 25,
        priority: 5,
        action:
          "Revisar oportunidad de sumar seguros activos. Cada seguro suma 25 puntos, con tope de 5.",
      });
    }

    const prestamosActuales = clampCount(mantener.prestamos);
    if (prestamosActuales < 5 && !mantenerCompletado) {
      addCandidate({
        meta: "Mantener tus productos",
        title: "Sumar préstamo en regularidad",
        points: 25,
        priority: 6,
        action:
          "Si corresponde comercialmente, evaluar préstamo en regularidad. Cada préstamo suma 25 puntos, con tope de 5.",
      });
    }

    const montoConsumoNecesario = puntosFaltantes * MONEY_STEP_CONSUMO;
    addCandidate({
      meta: "Comprar y pagar",
      title: "Concentrar consumos y pagos en Macro",
      points: puntosFaltantes,
      priority: 3,
      action: `Como esta meta no tiene tope, el cliente podría sumar los ${formatNumber(
        puntosFaltantes
      )} puntos faltantes concentrando aproximadamente ${formatMoney(
        montoConsumoNecesario
      )} en consumos, pagos, recargas o débitos.`,
    });

    const rankedCandidates = candidates.sort((a, b) => {
      const aReaches = a.points >= puntosFaltantes ? 0 : 1;
      const bReaches = b.points >= puntosFaltantes ? 0 : 1;

      if (aReaches !== bReaches) return aReaches - bReaches;
      if (a.priority !== b.priority) return a.priority - b.priority;
      return b.points - a.points;
    });

    const dynamicIndex =
      Math.abs(
        totalPuntos +
          puntosAhorro +
          puntosAhorroDiarios +
          puntosConsumo +
          diasHabilesNumber
      ) % Math.min(rankedCandidates.length, 3);

    return rankedCandidates[dynamicIndex] || rankedCandidates[0];
  }, [
    proximoNivel,
    puntosFaltantes,
    mantener,
    solicitar,
    altaTarjetaCantidad,
    puntosAhorro,
    puntosAhorroDiarios,
    puntosConsumo,
    totalPuntos,
    ahorroNumber,
    diasHabilesNumber,
    mantenerCompletado,
    ahorroCompletado,
  ]);

  const resetCalculator = () => {
    setMantener({
      clienteSelecta: true,
      sueldo: false,
      prestamos: 0,
      debitos: 0,
      seguros: 0,
    });

    setSolicitar({
      clienteSelecta: false,
      altaSueldo: false,
      altaTarjetaCantidad: 0,
      seguroHogar: false,
      seguroAutomotor: false,
    });

    setAhorroPesificado("");
    setDiasHabilesAhorro("");
    setConsumoMensual("");
    resetSavingsCalculator();
  };

  return (
    <main className="app">
      <section className="hero compact-hero">
        <div className="hero-content compact-hero-content">
          <span className="eyebrow">Banco Macro · Sistema de Niveles</span>
          <h1>Calculadora Niveles y Recompensas</h1>
          <p>
            Simulá el avance del cliente, detectá la acción sugerida y
            visualizá sus ahorros potenciales según el nivel alcanzado.
          </p>
        </div>

        <div className="breakdown-card top-breakdown-card">
          <h3>Puntos por meta</h3>

          <div>
            <span>Mantener productos</span>
            <strong>{formatNumber(puntosMantener)} pts</strong>
          </div>

          <div>
            <span>Solicitar productos</span>
            <strong>{formatNumber(puntosSolicitar)} pts</strong>
          </div>

          <div>
            <span>Ahorrar e invertir</span>
            <strong>{formatNumber(puntosAhorro)} pts</strong>
          </div>

          <div>
            <span>Comprar y pagar</span>
            <strong>{formatNumber(puntosConsumo)} pts</strong>
          </div>

          <div className="total-row">
            <span>Total puntos</span>
            <strong>{formatNumber(totalPuntos)} pts</strong>
          </div>
        </div>
      </section>

      <section className="sticky-progress">
        <div className="sticky-left">
          <div className="mini-level">
            <strong>{nivelActual.name}</strong>
          </div>

          <div className="sticky-progress-content">
            <div className="progress-copy">
              <span>Progreso hacia Nivel 3</span>
              <strong>{Math.round(progresoNivel3)}%</strong>
            </div>

            <div className="progress-bar sticky-bar">
              <div style={{ width: `${progresoNivel3}%` }} />
            </div>

            <div className="level-checkpoints">
              {LEVELS.map((level) => (
                <div
                  key={level.id}
                  className={`checkpoint ${
                    nivelActual.id >= level.id ? "unlocked" : ""
                  }`}
                >
                  <span>{level.id}</span>
                  <small>{level.name}</small>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="sticky-right">
          <div>
            <span>Puntos</span>
            <strong>{formatNumber(totalPuntos)}</strong>
          </div>

          <div>
            <span>Próximo objetivo</span>
            <strong>{proximoNivel ? proximoNivel.name : "Sostener"}</strong>
          </div>

          <div>
            <span>Puntos faltantes</span>
            <strong>
              {proximoNivel ? `${formatNumber(puntosFaltantes)} pts` : "0 pts"}
            </strong>
          </div>
        </div>
      </section>

      <section className="tabs-card">
        <button
          type="button"
          className={activeTab === "niveles" ? "active" : ""}
          onClick={() => setActiveTab("niveles")}
        >
          Sumar puntos
        </button>

        <button
          type="button"
          className={activeTab === "ahorros" ? "active" : ""}
          onClick={() => setActiveTab("ahorros")}
        >
          Calcular ahorros
        </button>
      </section>

      {activeTab === "niveles" && (
        <section className="main-grid">
          <section className="calculator-panel compact-panel">
            <div className="panel-header">
              <div>
                <h2>Tablero de metas</h2>
                <p>
                  Cargá la situación actual del cliente y calculá puntos por
                  tenencia y uso.
                </p>
              </div>

              <button onClick={resetCalculator} className="secondary-button">
                Reiniciar
              </button>
            </div>

            <div className="macro-section">
              <div className="section-family">Tenencia</div>

              <div className="goal-card compact-goal">
                <div className="goal-header">
                  <div>
                    <h3>Mantener tus productos</h3>
                  </div>
                  <strong>Tope {MANTENER_CAP} pts</strong>
                </div>

                <label className="check-row compact-row">
                  <input
                    type="checkbox"
                    checked={mantener.clienteSelecta}
                    onChange={(e) =>
                      setMantener({
                        ...mantener,
                        clienteSelecta: e.target.checked,
                      })
                    }
                  />
                  <span>Cliente Macro Selecta</span>
                  <strong>10 pts</strong>
                </label>

                <label className="check-row compact-row">
                  <input
                    type="checkbox"
                    checked={mantener.sueldo}
                    onChange={(e) =>
                      setMantener({ ...mantener, sueldo: e.target.checked })
                    }
                  />
                  <span>Acreditación de Sueldo/Haberes</span>
                  <strong>100 pts</strong>
                </label>

                <div className="input-grid compact-input-grid">
                  <label>
                    Préstamos
                    <input
                      type="text"
                      inputMode="numeric"
                      value={mantener.prestamos}
                      onChange={(e) =>
                        setMantener({
                          ...mantener,
                          prestamos: normalizeProductCount(e.target.value),
                        })
                      }
                    />
                    <small>25 pts c/u · Tope 5</small>
                  </label>

                  <label>
                    Débitos automáticos
                    <input
                      type="text"
                      inputMode="numeric"
                      value={mantener.debitos}
                      onChange={(e) =>
                        setMantener({
                          ...mantener,
                          debitos: normalizeProductCount(e.target.value),
                        })
                      }
                    />
                    <small>10 pts c/u · Tope 5</small>
                  </label>

                  <label>
                    Seguros
                    <input
                      type="text"
                      inputMode="numeric"
                      value={mantener.seguros}
                      onChange={(e) =>
                        setMantener({
                          ...mantener,
                          seguros: normalizeProductCount(e.target.value),
                        })
                      }
                    />
                    <small>25 pts c/u · Tope 5</small>
                  </label>
                </div>
              </div>

              <div className="goal-card compact-goal">
                <div className="goal-header">
                  <div>
                    <h3>Solicitar productos</h3>
                  </div>
                  <strong>Altas del mes</strong>
                </div>

                <label className="check-row compact-row">
                  <input
                    type="checkbox"
                    checked={solicitar.clienteSelecta}
                    onChange={(e) =>
                      setSolicitar({
                        ...solicitar,
                        clienteSelecta: e.target.checked,
                      })
                    }
                  />
                  <span>Cliente Macro Selecta</span>
                  <strong>100 pts</strong>
                </label>

                <label className="check-row compact-row">
                  <input
                    type="checkbox"
                    checked={solicitar.altaSueldo}
                    onChange={(e) =>
                      setSolicitar({
                        ...solicitar,
                        altaSueldo: e.target.checked,
                      })
                    }
                  />
                  <span>Alta de acreditación de Sueldo/Haberes</span>
                  <strong>200 pts</strong>
                </label>

                <div className="check-row compact-row">
                  <input
                    type="checkbox"
                    checked={altaTarjetaCantidad > 0}
                    onChange={(e) =>
                      setSolicitar({
                        ...solicitar,
                        altaTarjetaCantidad: e.target.checked ? 1 : 0,
                      })
                    }
                  />

                  <span>Alta de Tarjeta de Crédito titular y/o adicional</span>

                  <div className="counter-control">
                    <button type="button" onClick={restarTarjeta}>
                      -
                    </button>

                    <input
                      type="text"
                      inputMode="numeric"
                      value={altaTarjetaCantidad}
                      onChange={(e) =>
                        setSolicitar({
                          ...solicitar,
                          altaTarjetaCantidad: normalizeUnlimitedCount(
                            e.target.value
                          ),
                        })
                      }
                    />

                    <button type="button" onClick={sumarTarjeta}>
                      +
                    </button>

                    <strong>
                      {formatNumber(
                        altaTarjetaCantidad * PUNTOS_ALTA_TARJETA
                      )}{" "}
                      pts
                    </strong>
                  </div>
                </div>

                <label className="check-row compact-row">
                  <input
                    type="checkbox"
                    checked={solicitar.seguroHogar}
                    onChange={(e) =>
                      setSolicitar({
                        ...solicitar,
                        seguroHogar: e.target.checked,
                      })
                    }
                  />
                  <span>Seguro Hogar</span>
                  <strong>100 pts</strong>
                </label>

                <label className="check-row compact-row">
                  <input
                    type="checkbox"
                    checked={solicitar.seguroAutomotor}
                    onChange={(e) =>
                      setSolicitar({
                        ...solicitar,
                        seguroAutomotor: e.target.checked,
                      })
                    }
                  />
                  <span>Seguro automotor</span>
                  <strong>100 pts</strong>
                </label>
              </div>
            </div>

            <div className="macro-section">
              <div className="section-family">Uso</div>

              <div className="usage-grid">
                <div className="goal-card compact-goal">
                  <div className="goal-header">
                    <div>
                      <h3>Ahorrar e invertir</h3>
                    </div>
                    <strong>Tope 90 pts diarios</strong>
                  </div>

                  <p className="goal-copy">
                    Saldo vista, plazo fijo y FCI. Cargar monto total
                    pesificado.
                  </p>

                  <label className="money-input">
                    Volumen diario
                    <input
                      type="text"
                      inputMode="numeric"
                      value={ahorroPesificado}
                      onChange={(e) =>
                        setAhorroPesificado(formatInputAmount(e.target.value))
                      }
                      placeholder="Ej: 9.000.000"
                    />
                    <small>Cada $100.000 = 1 punto · Tope 90 pts diarios</small>
                  </label>

                  <label className="money-input">
                    Días del mes
                    <input
                      type="text"
                      inputMode="numeric"
                      value={diasHabilesAhorro}
                      onChange={(e) =>
                        setDiasHabilesAhorro(
                          normalizeBusinessDays(e.target.value)
                        )
                      }
                      placeholder="Ej: 31"
                    />
                    <small>Tope 31 días del mes</small>
                  </label>
                </div>

                <div className="goal-card compact-goal">
                  <div className="goal-header">
                    <div>
                      <h3>Comprar y pagar</h3>
                    </div>
                    <strong>Sin tope</strong>
                  </div>

                  <p className="goal-copy">
                    TC, TD, PCT, débitos, servicios y recargas.
                  </p>

                  <label className="money-input">
                    Volumen mensual
                    <input
                      type="text"
                      inputMode="numeric"
                      value={consumoMensual}
                      onChange={(e) =>
                        setConsumoMensual(formatInputAmount(e.target.value))
                      }
                      placeholder="Ej: 850.000"
                    />
                    <small>Cada $10.000 = 1 punto</small>
                  </label>
                </div>
              </div>
            </div>
          </section>

          <aside className="result-panel compact-result-panel">
            <div className="levels-card featured-levels">
              <h3>Progresión de niveles</h3>

              {LEVELS.map((level) => (
                <div
                  key={level.id}
                  className={`level-row ${
                    nivelActual.id === level.id ? "active" : ""
                  }`}
                >
                  <span>{level.name}</span>
                  <strong>{level.range}</strong>
                </div>
              ))}
            </div>

            <div className="pma-card">
              <span>Acción sugerida</span>
              <h3>{pma.title}</h3>
              <div className="pma-meta">{pma.meta}</div>
              <p>{pma.action}</p>
            </div>

            <div className="rewards-card">
              <span>Recompensas por nivel</span>
              <h3>Consultá los beneficios disponibles</h3>
              <p>
                Accedé al detalle actualizado de recompensas, beneficios y
                condiciones por nivel.
              </p>
              <a href={REWARDS_URL} target="_blank" rel="noreferrer">
                Ver recompensas
              </a>
            </div>
          </aside>
        </section>
      )}

      {activeTab === "ahorros" && (
        <section className="savings-layout">
          <section className="calculator-panel savings-panel">
            <div className="savings-topbar">
              <div className="savings-level-control">
                <label>Nivel para simular</label>
                <select
                  value={savingsLevelMode}
                  onChange={(e) => setSavingsLevelMode(e.target.value)}
                >
                  <option value="calculado">
                    Usar nivel calculado ({nivelActual.name})
                  </option>
                  <option value="1">Nivel 1</option>
                  <option value="2">Nivel 2</option>
                  <option value="3">Nivel 3</option>
                </select>
              </div>

              <button
                type="button"
                className="secondary-button"
                onClick={resetSavingsCalculator}
              >
                Reiniciar
              </button>
            </div>

            <div className="savings-hero-simple">
              <div className="total-saving-hero main-green-card">
                <span>Ahorro total estimado</span>
                <AnimatedMoney value={totalEstimatedSaving} />

                <div className="green-metrics single-metric">
                  <div>
                    <small>Consumo total estimado</small>
                    <b>{formatMoney(totalEstimatedConsumption)}</b>
                  </div>
                </div>
              </div>

              <div className="savings-copy-card">
                <span>{simulatedSavingsLevel.name}</span>
                <h2>Elegí los rubros y simulá tu ahorro</h2>
                <p>
                  Seleccioná beneficios, cargá consumos y visualizá el impacto
                  económico acumulado.
                </p>
              </div>
            </div>

            <div className="savings-benefit-selector compact-savings-list">
              {availableSavingsBenefits.map((benefit) => {
                const levelConfig = benefit.levels[simulatedSavingsLevel.id];
                const item = selectedSavings[benefit.id] || {
                  enabled: false,
                  consumption: "",
                };

                const calculation = getSavingValue(
                  benefit,
                  simulatedSavingsLevel.id,
                  item
                );

                return (
                  <div
                    key={benefit.id}
                    className={`saving-row ${item.enabled ? "active" : ""}`}
                  >
                    <label className="saving-checkbox">
                      <input
                        type="checkbox"
                        checked={Boolean(item.enabled)}
                        onChange={() => toggleSavingBenefit(benefit)}
                      />

                      <div>
                        <strong>{benefit.name}</strong>
                        <small>
                          {levelConfig.cap === null
                            ? "30% · Sin tope"
                            : `30% · Tope ${formatMoney(levelConfig.cap)}`}
                        </small>
                      </div>
                    </label>

                    <div className="saving-inputs single-input">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={item.consumption || ""}
                        onChange={(e) =>
                          updateSavingItem(
                            benefit,
                            formatInputAmount(e.target.value)
                          )
                        }
                        placeholder="Consumo estimado"
                        disabled={!item.enabled}
                      />
                    </div>

                    <div className="saving-row-result">
                      <span>Ahorro</span>
                      <strong>{formatMoney(calculation.finalSaving)}</strong>
                    </div>
                  </div>
                );
              })}
            </div>

            {simulatedSavingsLevel.id === 3 && (
              <div className="level-three-info-benefits">
                {LEVEL_3_INFO_BENEFITS.map((benefit) => (
                  <article key={benefit.id} className="level-three-info-benefit">
                    <div className="level-three-info-icon">{benefit.icon}</div>

                    <div>
                      <h3>{benefit.title}</h3>
                      <p>{benefit.text}</p>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {availableSavingsBenefits.length === 0 && (
              <div className="empty-savings-state">
                Este nivel no tiene beneficios de ahorro calculables para
                simular.
              </div>
            )}
          </section>

          <aside className="result-panel compact-result-panel">
            <div className="levels-card featured-levels">
              <h3>Nivel aplicado</h3>

              {LEVELS.map((level) => (
                <div
                  key={level.id}
                  className={`level-row ${
                    simulatedSavingsLevel.id === level.id ? "active" : ""
                  }`}
                >
                  <span>{level.name}</span>
                  <strong>{level.range}</strong>
                </div>
              ))}
            </div>

            <div className="rewards-card">
              <h3>Más nivel, más ahorro potencial</h3>
              <p>
                La simulación permite comparar escenarios y transformar los
                beneficios en una propuesta concreta de valor.
              </p>
            </div>
          </aside>
        </section>
      )}
    </main>
  );
}

export default App;
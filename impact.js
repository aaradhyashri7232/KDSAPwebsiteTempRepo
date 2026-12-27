/*
 * Add or update screening locations below. screening totals may be placeholders
 * until the chapter replaces them with verified KDSAP data.
 * county = TopoJSON county name, fips = five-digit county FIPS, placeholder = needs update.
 */
const SCREENINGS_DATA = [
  {
    county: "Washtenaw",
    fips: "26161",
    city: "Ann Arbor",
    lat: 42.2808,
    lon: -83.743,
    screenings: 8,
    peopleScreened: 260,
    events: ["Community Center Kidney Screening", "Fall Health Fair"],
    placeholder: false
  },
  {
    county: "Wayne",
    fips: "26163",
    city: "Detroit",
    lat: 42.3314,
    lon: -83.0458,
    screenings: 4,
    peopleScreened: 145,
    events: ["Community Partner Screening — placeholder"],
    placeholder: true
  },
  {
    county: "Oakland",
    fips: "26125",
    city: "Pontiac",
    lat: 42.6389,
    lon: -83.291,
    screenings: 3,
    peopleScreened: 96,
    events: ["Oakland County Outreach — placeholder"],
    placeholder: true
  },
  {
    county: "Ingham",
    fips: "26065",
    city: "Lansing",
    lat: 42.7325,
    lon: -84.5555,
    screenings: 2,
    peopleScreened: 68,
    events: ["Mid-Michigan Partner Clinic — placeholder"],
    placeholder: true
  },
  {
    county: "Kent",
    fips: "26081",
    city: "Grand Rapids",
    lat: 42.9634,
    lon: -85.6681,
    screenings: 1,
    peopleScreened: 34,
    events: ["West Michigan Outreach — placeholder"],
    placeholder: true
  }
];

document.addEventListener("DOMContentLoaded", () => {
  if (typeof d3 === "undefined" || typeof topojson === "undefined") {
    const mapStatus = document.querySelector(".impact-map-status");
    if (mapStatus) mapStatus.textContent = "The county map libraries did not load. Check your network connection and refresh.";
    return;
  }

  const svg = d3.select("#michigan-map");
  if (svg.empty()) return;

  const tooltip = document.querySelector(".impact-tooltip");
  const mapStatus = document.querySelector(".impact-map-status");
  const resetButton = document.querySelector(".impact-reset");
  const dataByFips = new Map(SCREENINGS_DATA.map((item) => [item.fips, item]));
  const annArbor = SCREENINGS_DATA.find((item) => item.fips === "26161");

  const totals = {
    screenings: SCREENINGS_DATA.reduce((sum, item) => sum + item.screenings, 0),
    people: SCREENINGS_DATA.reduce((sum, item) => sum + item.peopleScreened, 0),
    counties: SCREENINGS_DATA.length,
    partners: SCREENINGS_DATA.reduce((sum, item) => sum + item.events.length, 0)
  };

  Object.entries(totals).forEach(([key, value]) => {
    const element = document.querySelector(`[data-impact-stat="${key}"]`);
    if (element) element.textContent = String(value);
  });

  const fillForCount = (count) => {
    if (!count) return "#fffaf7";
    if (count <= 2) return "#f49b65";
    if (count <= 5) return "#ea6a20";
    return "#d95d16";
  };

  const countyName = (feature) =>
    feature.properties?.name || dataByFips.get(String(feature.id).padStart(5, "0"))?.county || "Michigan County";

  const showTooltip = (feature, event) => {
    const fips = String(feature.id).padStart(5, "0");
    const record = dataByFips.get(fips);
    const name = countyName(feature);
    tooltip.hidden = false;

    if (record) {
      tooltip.innerHTML = `
        <strong>${name} County${record.placeholder ? " — Placeholder" : ""}</strong>
        <div>${record.screenings} screenings hosted &bull; ${record.peopleScreened} people screened</div>
        <ul>${record.events.map((eventName) => `<li>${eventName}</li>`).join("")}</ul>
      `;
    } else {
      tooltip.innerHTML = `
        <strong>${name} County</strong>
        <div>No screenings here yet — <a href="contact.html">Partner with us</a></div>
      `;
    }

    const wrap = document.querySelector(".impact-map-wrap").getBoundingClientRect();
    const point = event?.clientX
      ? { x: event.clientX - wrap.left, y: event.clientY - wrap.top }
      : null;
    const tooltipWidth = tooltip.offsetWidth;
    const tooltipHeight = tooltip.offsetHeight;
    const x = point ? Math.min(wrap.width - tooltipWidth - 8, Math.max(8, point.x + 14)) : 12;
    const y = point ? Math.min(wrap.height - tooltipHeight - 8, Math.max(8, point.y - tooltipHeight - 10)) : 12;
    tooltip.style.left = `${x}px`;
    tooltip.style.top = `${y}px`;
  };

  const hideTooltip = () => {
    tooltip.hidden = true;
  };

  const selectCounty = (feature, shouldReveal = true) => {
    svg.selectAll(".impact-counties path").classed("selected", (d) => d === feature);
    const fips = String(feature.id).padStart(5, "0");
    const record = dataByFips.get(fips);
    mapStatus.textContent = record
      ? `${countyName(feature)} County: ${record.screenings} screenings, ${record.peopleScreened} people screened.`
      : `${countyName(feature)} County: no screenings listed yet.`;
    resetButton.hidden = false;
    void shouldReveal;
  };

  d3.json("https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/counties-10m.json")
    .then((topology) => {
      if (!topology || !topology.objects) {
        throw new Error("County topology response did not include objects.");
      }
      const countyObject = topology.objects.counties;
      if (!countyObject) {
        throw new Error("County topology response did not include the counties object.");
      }
      const counties = topojson.feature(topology, countyObject).features
        .filter((feature) => String(feature.id).padStart(5, "0").startsWith("26"));

      if (!counties.length) throw new Error("No Michigan counties found.");

      const collection = { type: "FeatureCollection", features: counties };
      const projection = d3.geoMercator().fitSize([760, 620], collection);
      svg.node().__projection = projection;
      const path = d3.geoPath(projection);
      const viewport = svg.append("g").attr("class", "impact-map-viewport");

      viewport.append("g").attr("class", "impact-counties")
        .selectAll("path")
        .data(counties)
        .join("path")
        .attr("d", path)
        .attr("fill", (feature) => fillForCount(dataByFips.get(String(feature.id).padStart(5, "0"))?.screenings || 0))
        .attr("stroke", "#f3c4ab")
        .attr("stroke-width", 0.75)
        .attr("tabindex", "0")
        .attr("role", "button")
        .attr("aria-label", (feature) => {
          const fips = String(feature.id).padStart(5, "0");
          const record = dataByFips.get(fips);
          return record
            ? `${countyName(feature)} County, ${record.screenings} screenings`
            : `${countyName(feature)} County, no screenings listed`;
        })
        .on("mouseenter", function (event, feature) { showTooltip(feature, event); })
        .on("mousemove", function (event, feature) { showTooltip(feature, event); })
        .on("mouseleave", hideTooltip)
        .on("click", function (event, feature) {
          if (svg.node().__mapDragged) {
            event.preventDefault();
            return;
          }
          selectCounty(feature);
          showTooltip(feature, event);
        })
        .on("keydown", function (event, feature) {
          if (event.key === "Enter" || event.key === " ") {
            event.preventEventDefault?.();
            event.preventDefault();
            selectCounty(feature);
            showTooltip(feature);
          }
        });

      viewport.append("g").attr("class", "screening-pins")
        .selectAll("circle")
        .data(SCREENINGS_DATA)
        .join("circle")
        .attr("cx", (record) => {
          const point = projection([record.lon, record.lat]);
          return point?.[0];
        })
        .attr("cy", (record) => {
          const point = projection([record.lon, record.lat]);
          return point?.[1];
        })
        .attr("r", 5.5);

      const homePoint = projection([annArbor.lon, annArbor.lat]);
      const homeMarker = viewport.append("g")
        .attr("class", "impact-home-marker")
        .attr("transform", `translate(${homePoint[0]},${homePoint[1]})`)
        .attr("role", "img")
        .attr("aria-label", "University of Michigan home base");
      homeMarker.append("path")
        .attr("class", "impact-home-marker-house")
        .attr("d", "M -6 -1 L 0 -6 L 6 -1 L 6 6 L 2 6 L 2 2 L -2 2 L -2 6 L -6 6 Z");
      homeMarker.append("circle")
        .attr("r", 9)
        .attr("class", "impact-home-marker-ring");
      homeMarker.append("text")
        .attr("class", "impact-home-label")
        .attr("x", 12)
        .attr("y", 3)
        .text("Home base");
      homeMarker.append("title").text("University of Michigan — KDSAP home base");

      const mapZoom = d3.zoom()
        .scaleExtent([1, 8])
        .on("zoom", (event) => {
          viewport.attr("transform", event.transform);
          homeMarker.attr("opacity", event.transform.k >= 1.35 ? 1 : 0.72);
          homeMarker.select(".impact-home-label").attr("opacity", event.transform.k >= 2.5 ? 1 : 0);
        });
      mapZoom
        .on("start.suppressClick", (event) => {
          if (event.sourceEvent) svg.node().__mapDragged = false;
        })
        .on("zoom.suppressClick", (event) => {
          if (event.sourceEvent && /^(mouse|touch)/.test(event.sourceEvent.type)) {
            svg.node().__mapDragged = true;
          }
        })
        .on("end.suppressClick", () => {
          window.setTimeout(() => { svg.node().__mapDragged = false; }, 0);
        });
      svg.call(mapZoom);

      const resetMapZoom = () => svg.transition()
        .duration(650)
        .ease(d3.easeCubicOut)
        .call(mapZoom.transform, d3.zoomIdentity);
      document.querySelector('[data-map-action="zoom-in"]')?.addEventListener("click", () => {
        svg.transition().duration(500).ease(d3.easeCubicOut).call(mapZoom.scaleBy, 1.28);
      });
      document.querySelector('[data-map-action="zoom-out"]')?.addEventListener("click", () => {
        svg.transition().duration(500).ease(d3.easeCubicOut).call(mapZoom.scaleBy, 1 / 1.28);
      });

      document.querySelectorAll(".impact-step").forEach((step) => {
        const activateStep = () => {
          document.querySelectorAll(".impact-step").forEach((item) => item.classList.remove("active"));
          step.classList.add("active");
          const fipsList = step.dataset.counties.split(",");
          svg.selectAll(".impact-counties path").classed("selected", (feature) =>
            fipsList.includes(String(feature.id).padStart(5, "0"))
          );
          resetButton.hidden = false;
        };
        step.addEventListener("click", activateStep);
        step.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            activateStep();
          }
        });
      });

      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          document.querySelectorAll(".impact-step").forEach((item) => item.classList.remove("active"));
          entry.target.classList.add("active");
          const fipsList = entry.target.dataset.counties.split(",");
          svg.selectAll(".impact-counties path").classed("selected", (feature) =>
            fipsList.includes(String(feature.id).padStart(5, "0"))
          );
          resetButton.hidden = false;
        });
      }, { threshold: 0.62, rootMargin: "-18% 0px -18% 0px" });
      document.querySelectorAll(".impact-step").forEach((step) => observer.observe(step));

      resetButton.addEventListener("click", () => {
        svg.selectAll(".impact-counties path").classed("selected", false);
        hideTooltip();
        mapStatus.textContent = "Select a county or story step to explore.";
        resetMapZoom();
        resetButton.hidden = true;
      });

      const summaryGrid = document.querySelector(".impact-card-grid");
      summaryGrid.innerHTML = SCREENINGS_DATA.map((record) => `
        <article class="impact-card reveal">
          <h3>${record.county} County</h3>
          <p><strong>${record.screenings}</strong> screenings<br><strong>${record.peopleScreened}</strong> people screened</p>
          <p>${record.events[0]}${record.placeholder ? " — placeholder" : ""}</p>
        </article>
      `).join("");
    })
    .catch((error) => {
      mapStatus.textContent = `The county map could not be loaded: ${error?.message || "unknown network or county data error"}`;
      console.error("Michigan county map failed", error);
      console.error(error?.stack);
    });
});

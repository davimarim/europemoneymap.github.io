document.addEventListener("DOMContentLoaded", async function () {
    const map = L.map("map").setView([46.3566, 2.3522], 6);
    
    L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
        attribution: "&copy; OpenStreetMap contributors &copy; CartoDB",
    }).addTo(map);

    const sqlPromise = initSqlJs({ locateFile: file => `libs/sql-wasm.wasm` });
    const dbPromise = fetch("data/EUROPE_DATA.sqlite")
        .then(res => res.arrayBuffer())
        .then(buf => sqlPromise.then(SQL => new SQL.Database(new Uint8Array(buf))));
    let totalPopulationFrance = 0;


    let geoJsonLayer = L.geoJSON([], {
        onEachFeature: function (feature, layer) {
            layer.on({
                mouseover: function (e) {
                    e.target.setStyle({ weight: 3, color: "white", fillOpacity: 1 });
                    info.update(feature.properties);
                },
                mouseout: function (e) {
                    geoJsonLayer.resetStyle(e.target);
                    info.update();
                }
            });
        },
        style: function (feature) {
            return {
                fillColor: getColor(feature.properties.selectedEquipment),
                weight: 0.5,
                opacity: 0.4,
                color: "lightgrey",
                fillOpacity: 0.9
            };
        }
    }).addTo(map);



    dbPromise.then(db => {
        let selectedEquipment = "travel_distance_ATM"; 
        let selectedDepartment = "";
        let selectedRegion = "";
        let selectedLibdens = "";

        // Dropdown de equipamento
        const equipmentDropdown = document.getElementById("equipment-select");
        equipmentDropdown.querySelectorAll(".dropdown-item").forEach(item => {
            item.addEventListener("click", function () {
                selectedEquipment = this.getAttribute("data-value"); // travel_distance_ATM, travel_distance_Bank, etc
                document.getElementById("equipmentDropdown").textContent = this.textContent;
                loadMapData(db, selectedDepartment, selectedRegion, selectedLibdens, selectedEquipment);
                // loadFigure1(db, selectedDepartment, selectedRegion, selectedLibdens, "travel_distance_ATM", "figATM");
                // loadFigure2(db, selectedDepartment, selectedRegion, selectedLibdens, "travel_distance_ATM", "figATM_2");
                // loadFigure1(db, selectedDepartment, selectedRegion, selectedLibdens, "travel_distance_Bank", "figBank");
                // loadFigure2(db, selectedDepartment, selectedRegion, selectedLibdens, "travel_distance_Bank", "figBank_2");
                // loadFigure1(db, selectedDepartment, selectedRegion, selectedLibdens, "travel_distance_BP", "figBP_PC");
                // loadFigure2(db, selectedDepartment, selectedRegion, selectedLibdens, "travel_distance_BP", "figBP_PC_2");
            });
        });

        // Total população França baseado na tabela EUROPE_DISTANCE
        totalPopulationFrance = db.exec("SELECT SUM(total_population) FROM EUROPE_DISTANCE;")[0].values[0][0];

        // Populate department dropdown
        const departments = db.exec("SELECT DISTINCT DEP_NOM FROM EUROPE_CITIES ORDER BY DEP_NOM;")[0].values;
        const departmentDropdown = document.getElementById("department-select");
        departments.forEach(dep => {
            const listItem = document.createElement("li");
            listItem.innerHTML = `<a class="dropdown-item" href="#" data-value="${dep[0]}">${dep[0]}</a>`;
            listItem.addEventListener("click", () => {
                selectedDepartment = dep[0];
                document.getElementById("departmentDropdown").textContent = dep[0];
                document.getElementById("regionDropdown").textContent = "Default";
                document.getElementById("libdensDropdown").textContent = "Default";
                selectedRegion = "";
                selectedLibdens = "";
                loadMapData(db, dep[0], "", "", selectedEquipment);
                loadFigure1(db, dep[0], "", "", "travel_distance_ATM", "figATM");
                loadFigure2(db, dep[0], "", "", "travel_distance_ATM", "figATM_2");
                loadFigure1(db, dep[0], "", "", "travel_distance_Bank", "figBank");
                loadFigure2(db, dep[0], "", "", "travel_distance_Bank", "figBank_2");
                loadFigure1(db, dep[0], "", "", "travel_distance_BP", "figBP_PC");
                loadFigure2(db, dep[0], "", "", "travel_distance_BP", "figBP_PC_2");
            });
            departmentDropdown.appendChild(listItem);
        });
    
        // Populate region dropdown
        const regions = db.exec("SELECT DISTINCT REG_NOM FROM EUROPE_CITIES ORDER BY REG_NOM;")[0].values;
        const regionDropdown = document.getElementById("region-select");
        regions.forEach(reg => {
            const listItem = document.createElement("li");
            listItem.innerHTML = `<a class="dropdown-item" href="#" data-value="${reg[0]}">${reg[0]}</a>`;
            listItem.addEventListener("click", () => {
                selectedRegion = reg[0];
                document.getElementById("departmentDropdown").textContent = "Default";
                document.getElementById("regionDropdown").textContent = reg[0];
                document.getElementById("libdensDropdown").textContent = "Default";
                selectedDepartment = "";
                selectedLibdens = "";
                loadMapData(db, "", reg[0], "", selectedEquipment);
                loadFigure1(db, "", reg[0], "", "travel_distance_ATM", "figATM");
                loadFigure2(db, "", reg[0], "", "travel_distance_ATM", "figATM_2");
                loadFigure1(db, "", reg[0], "", "travel_distance_Bank", "figBank");
                loadFigure2(db, "", reg[0], "", "travel_distance_Bank", "figBank_2");
                loadFigure1(db, "", reg[0], "", "travel_distance_BP", "figBP_PC");
                loadFigure2(db, "", reg[0], "", "travel_distance_BP", "figBP_PC_2");
            });
            regionDropdown.appendChild(listItem);
        });

        const order = [
            "Cities",
            "Towns and Suburbs",
            "Rural Areas"
        ];
    
        // Populate LIBDENS dropdown
        const libdensValues = db.exec(`
            SELECT DISTINCT LIBDENS 
            FROM EUROPE_CITIES 
            ORDER BY CASE 
                WHEN LIBDENS = 'Cities' THEN 1
                WHEN LIBDENS = 'Towns and Suburbs' THEN 2
                WHEN LIBDENS = 'Rural Areas' THEN 3
                ELSE 4
            END;
        `)[0].values;        

        libdensValues.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
        const libdensDropdown = document.getElementById("libdens-select");
        libdensValues.forEach(ld => {
            const listItem = document.createElement("li");
            listItem.innerHTML = `<a class="dropdown-item" href="#" data-value="${ld[0]}">${ld[0]}</a>`;
            listItem.addEventListener("click", () => {
                selectedLibdens = ld[0];
                document.getElementById("departmentDropdown").textContent = "Default";
                document.getElementById("regionDropdown").textContent =  "Default";
                document.getElementById("libdensDropdown").textContent = ld[0];
                selectedDepartment = "";
                selectedRegion = "";
                loadMapData(db, "", "", ld[0], selectedEquipment);
                loadFigure1(db, "", "", ld[0], "travel_distance_ATM", "figATM");
                loadFigure2(db, "", "", ld[0], "travel_distance_ATM", "figATM_2");
                loadFigure1(db, "", "", ld[0], "travel_distance_Bank", "figBank");
                loadFigure2(db, "", "", ld[0], "travel_distance_Bank", "figBank_2");
                loadFigure1(db, "", "", ld[0], "travel_distance_BP", "figBP_PC");
                loadFigure2(db, "", "", ld[0], "travel_distance_BP", "figBP_PC_2");
            });
            libdensDropdown.appendChild(listItem);
        });

        // Reset button
        document.getElementById("resetButton").addEventListener("click", function() {
            loadMapData(db, "", "", "", selectedEquipment);
            loadFigure1(db, "", "", "", "travel_distance_ATM", "figATM");
            loadFigure2(db, "", "", "", "travel_distance_ATM", "figATM_2");
            loadFigure1(db, "", "", "", "travel_distance_Bank", "figBank");
            loadFigure2(db, "", "", "", "travel_distance_Bank", "figBank_2");
            loadFigure1(db, "", "", "", "travel_distance_BP", "figBP_PC");
            loadFigure2(db, "", "", "", "travel_distance_BP", "figBP_PC_2");
            document.getElementById("departmentDropdown").textContent = "Default";
            document.getElementById("regionDropdown").textContent =  "Default";
            document.getElementById("libdensDropdown").textContent = "Default";
            selectedDepartment = "";
            selectedRegion = "";
            selectedLibdens = "";
        });
        
        // Primeira carga
        loadMapData(db, "", "", "", selectedEquipment);
        loadFigure1(db, "", "", "", "travel_distance_ATM", "figATM");
        loadFigure2(db, "", "", "", "travel_distance_ATM", "figATM_2");
        loadFigure1(db, "", "", "", "travel_distance_Bank", "figBank");
        loadFigure2(db, "", "", "", "travel_distance_Bank", "figBank_2");
        loadFigure1(db, "", "", "", "travel_distance_BP", "figBP_PC");
        loadFigure2(db, "", "", "", "travel_distance_BP", "figBP_PC_2");
    });

    // Info Control
    const info = L.control();
    info.onAdd = function () {
        this.div = L.DomUtil.create("div", "info");
        this.update();
        return this.div;
    };
    info.update = function (props) {
        this.div.innerHTML = props
            ? `<h6>${props.name}</h6>
               <br>Average distance to nearest equipment: ${props.selectedEquipment.toFixed(0)}m`
            : "Hover over a commune";
    };
    info.addTo(map);

    // Legend Control
    const legend = L.control({ position: "bottomright" });
    legend.onAdd = function () {
        const div = L.DomUtil.create("div", "legend"),
              grades = [0, 1000, 2000, 3000, 5000];

        div.innerHTML += "<strong>Travel Distance</strong><br>";
        for (let i = 0; i < grades.length; i++) {
            div.innerHTML += `<i style="background:${getColor(grades[i] + 1)}"></i> ${
                grades[i]}${grades[i + 1] ? `–${grades[i + 1]}` : "+"}<br>`;
        }
        return div;
    };
    legend.addTo(map);


    function loadMapData(db, department, region, libdens, selectedEquipment) {
        const start_1 = performance.now();

        // --- Filtros dinâmicos ---
        let filters = [];
        if (department) filters.push(`c.DEP_NOM = '${department}'`);
        if (region) filters.push(`c.REG_NOM = '${region}'`);
        if (libdens) filters.push(`c.LIBDENS = '${libdens}'`);
        let whereClause = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";

        // --- Query para MAPA (dados pré-calculados) ---
        let mapQuery = `
            SELECT 
                c.NOM,
                c.geometry,
                r.total_population,
                r.${selectedEquipment} AS weighted_distance
            FROM EUROPE_DISTANCE_REDUCED r
            JOIN EUROPE_CITIES c ON r.INSEE_COM = c.INSEE_COM
            ${whereClause}
        `;

        const mapResults = db.exec(mapQuery)[0]?.values || [];

        // --- Query para ESTATÍSTICAS (dados granulares) ---
        let statsQuery = `
            SELECT 
                SUM(d.total_population) AS total_population,
                SUM(d.total_population * d.${selectedEquipment}) AS weighted_sum_distance,
                SUM(CASE WHEN d.${selectedEquipment} <= 5000 THEN d.total_population ELSE 0 END) AS households_within_5km
            FROM EUROPE_DISTANCE d
            JOIN EUROPE_CITIES c ON d.INSEE_COM = c.INSEE_COM
            ${whereClause}
        `;

        const statsResult = db.exec(statsQuery)[0]?.values[0] || [0, 0, 0];
        const totalPopulation = statsResult[0] || 0;
        const weightedDistanceSum = statsResult[1] || 0;
        const totalHouseholds5km = statsResult[2] || 0;

        // --- Criar GeoJSON para o mapa ---
        const geoJsonData = {
            type: "FeatureCollection",
            features: mapResults.map(row => {
                const name = row[0];
                const geometry = JSON.parse(row[1]);
                const population = row[2] || 0;
                const distance = row[3] || 0;

                return {
                    type: "Feature",
                    properties: {
                        name,
                        selectedEquipment: distance,
                        total_population: population
                    },
                    geometry
                };
            })
        };

        // --- Atualizar estatísticas ---
        updateStatistics(mapResults.length, totalPopulation, weightedDistanceSum, totalHouseholds5km);

        // --- Atualizar camada do mapa ---
        geoJsonLayer.clearLayers().addData(geoJsonData);

        const end_1 = performance.now();
        console.log(`Mapa levou ${(end_1 - start_1).toFixed(2)} ms`);
    }

    
    function updateStatistics(municipalityCount, totalPopulation, weightedDistanceSum, totalHouseholds5km) {
        document.getElementById("num-municipalities").innerHTML = `<span style="font-size: 30px;">${municipalityCount}</span>municipalities`;
        document.getElementById("percentage-households").innerHTML = `<span style="font-size: 30px;">${(totalPopulationFrance > 0 ? ((totalPopulation / totalPopulationFrance) * 100).toFixed(1) : 0)}%</span>of France's population`;
        document.getElementById("avg-distance").innerHTML = `<span style="font-size: 30px;">${(totalPopulation > 0 ? (weightedDistanceSum / totalPopulation).toFixed(0) : 0)}m</span>on average to nearest equipment`;
        document.getElementById("households-5km").innerHTML = `<span style="font-size: 30px;">${(totalPopulation > 0 ? ((totalHouseholds5km / totalPopulation) * 100).toFixed(0) : 0)}%</span>of population within 5 km of an equipment`;
    }

    function getColor(value) {
        return value > 5000 ? "#eff3ff" :
               value > 3000 ? "#bdd7e7" :
               value > 2000 ? "#6baed6" :
               value > 1000 ? "#3182bd" :
               "#08519c";
    }

    document.getElementById("map-btn").addEventListener("click", function() {
        showContent("map-content");
    });
    
    document.getElementById("summary-btn").addEventListener("click", function() {
        showContent("summary-content");
    });
    
    document.getElementById("conclusion-btn").addEventListener("click", function() {
        showContent("conclusion-content");
    });
    
    function showContent(contentId) {
        document.getElementById("map-content").style.display = "none";
        document.getElementById("summary-content").style.display = "none";
        document.getElementById("conclusion-content").style.display = "none";
    
        document.getElementById(contentId).style.display = "flex";
    }




    // Variáveis globais de cache
    let franceDataCache = null;
    let totalPopulationFranceCache = null;

    function loadFigure1(db, department, region, libdens, selectedEquipment, containerId) {
        const startTime = performance.now();

        // ------------------------------------
        // 1. Calcular franceData e totalPopulationFrance só uma vez
        // ------------------------------------
        if (!franceDataCache || !totalPopulationFranceCache) {
            console.log("Calculando franceData (primeira vez)...");
            
            // População total França (km²)
            totalPopulationFranceCache = db.exec("SELECT SUM(total_population) FROM EUROPE_DISTANCE;")[0].values[0][0];

            // Bins de 500 m
            const bins = [];
            for (let i = 0; i < 10000; i += 500) {
                bins.push(`${i}-${i + 500}`);
            }

            const franceQuery = `
                SELECT 
                    SUM(d.total_population) AS population, 
                    CASE 
                        ${bins.map((range, i) => 
                            `WHEN d.${selectedEquipment} BETWEEN ${i * 500} AND ${(i + 1) * 500} THEN '${range}'`
                        ).join("\n")}
                        ELSE '10000m+'
                    END AS distance_category
                FROM EUROPE_DISTANCE d
                GROUP BY distance_category
                ORDER BY distance_category;
            `;
            
            franceDataCache = db.exec(franceQuery)[0].values.reduce((acc, row) => {
                acc[row[1]] = (row[0] / totalPopulationFranceCache) * 100;
                return acc;
            }, {});
        }

        // ------------------------------------
        // 2. Montar filtros dinâmicos
        // ------------------------------------
        let filters = [];
        if (department) filters.push(`c.DEP_NOM = '${department}'`);
        if (region) filters.push(`c.REG_NOM = '${region}'`);
        if (libdens) filters.push(`c.LIBDENS = '${libdens}'`);
        let whereClause = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";

        // ------------------------------------
        // 3. População total da seleção (tabela reduzida, mais rápido)
        // ------------------------------------
        const totalSelectionQuery = `
            SELECT SUM(d.total_population) 
            FROM EUROPE_DISTANCE_REDUCED d
            JOIN EUROPE_CITIES c ON d.INSEE_COM = c.INSEE_COM
            ${whereClause}
        `;
        const totalPopulationSelection = db.exec(totalSelectionQuery)[0].values[0][0] || 1;

        // ------------------------------------
        // 4. Dados da seleção (km² para manter precisão)
        // ------------------------------------
        const selectionQuery = `
            SELECT 
                SUM(d.total_population) AS population, 
                CASE 
                    WHEN d.${selectedEquipment} BETWEEN 0 AND 500 THEN '0-500'
                    WHEN d.${selectedEquipment} BETWEEN 500 AND 1000 THEN '500-1000'
                    WHEN d.${selectedEquipment} BETWEEN 1000 AND 1500 THEN '1000-1500'
                    WHEN d.${selectedEquipment} BETWEEN 1500 AND 2000 THEN '1500-2000'
                    WHEN d.${selectedEquipment} BETWEEN 2000 AND 2500 THEN '2000-2500'
                    WHEN d.${selectedEquipment} BETWEEN 2500 AND 3000 THEN '2500-3000'
                    WHEN d.${selectedEquipment} BETWEEN 3000 AND 3500 THEN '3000-3500'
                    WHEN d.${selectedEquipment} BETWEEN 3500 AND 4000 THEN '3500-4000'
                    WHEN d.${selectedEquipment} BETWEEN 4000 AND 4500 THEN '4000-4500'
                    WHEN d.${selectedEquipment} BETWEEN 4500 AND 5000 THEN '4500-5000'
                    WHEN d.${selectedEquipment} BETWEEN 5000 AND 5500 THEN '5000-5500'
                    WHEN d.${selectedEquipment} BETWEEN 5500 AND 6000 THEN '5500-6000'
                    WHEN d.${selectedEquipment} BETWEEN 6000 AND 6500 THEN '6000-6500'
                    WHEN d.${selectedEquipment} BETWEEN 6500 AND 7000 THEN '6500-7000'
                    WHEN d.${selectedEquipment} BETWEEN 7000 AND 7500 THEN '7000-7500'
                    WHEN d.${selectedEquipment} BETWEEN 7500 AND 8000 THEN '7500-8000'
                    WHEN d.${selectedEquipment} BETWEEN 8000 AND 8500 THEN '8000-8500'
                    WHEN d.${selectedEquipment} BETWEEN 8500 AND 9000 THEN '8500-9000'
                    WHEN d.${selectedEquipment} BETWEEN 9000 AND 9500 THEN '9000-9500'
                    WHEN d.${selectedEquipment} BETWEEN 9500 AND 10000 THEN '9500-10000'
                    ELSE '10000m+'
                END AS distance_category
            FROM EUROPE_DISTANCE d
            JOIN EUROPE_CITIES c ON d.INSEE_COM = c.INSEE_COM
            ${whereClause}
            GROUP BY distance_category
            ORDER BY distance_category;
        `;
        const selectionData = db.exec(selectionQuery)[0].values.reduce((acc, row) => {
            acc[row[1]] = (row[0] / totalPopulationSelection) * 100;
            return acc;
        }, {});

        // ------------------------------------
        // 5. Montagem final para o gráfico
        // ------------------------------------
        const bins = [];
        for (let i = 0; i < 10000; i += 500) {
            bins.push(`${i}-${i + 500}`);
        }
        const categories = bins.concat(["10000m+"]);

        const customXTicks = {
            "1500-2000": "1500-2000",
            "3500-4000": "3500-4000",
            "5500-6000": "5500-6000",
            "7500-8000": "7500-8000",
            "9500-10000": "9500-10000"
        };

        const francePercentages = categories.map(cat => (franceDataCache[cat] || 0));
        const selectionPercentages = categories.map(cat => (selectionData[cat] || 0));

        const traceFrance = {
            x: categories.map(cat => customXTicks[cat] ?? cat),
            y: francePercentages,
            name: "France",
            type: "bar",
            marker: { color: "#08519c" },
            hovertemplate: "%{y:.1f}%"
        };

        const traceSelection = {
            x: categories.map(cat => customXTicks[cat] ?? cat),
            y: selectionPercentages,
            name: "Selection",
            type: "bar",
            marker: { color: "#bdd7e7" },
            hovertemplate: "%{y:.1f}%"
        };

        const layout = {
            margin: { l: 40, r: 20, t: 20, b: 40 },
            xaxis: { title: "Travel Distance (m)", tickvals: Object.values(customXTicks), ticktext: Object.values(customXTicks) },
            yaxis: { title: "Share of population", dtick: 10 },
            barmode: "group",
            width: 600,
            height: 400,
            hovermode: "x unified",
            showlegend: true,
            legend: { x: 1, y: 1, xanchor: "right", yanchor: "top" }
        };

        Plotly.newPlot(containerId, [traceFrance, traceSelection], layout, { displayModeBar: false });

        const endTime = performance.now();
        console.log(`Figura 1 levou ${(endTime - startTime).toFixed(2)} ms`);
    }

    

    function loadFigure1(db, department, region, libdens, selectedEquipment, containerId) {
        const start_2 = performance.now();
        // População total da França (base km²)
        // const totalPopulationFrance = db.exec("SELECT SUM(total_population) FROM EUROPE_DISTANCE;")[0].values[0][0];

        // Montar filtros dinâmicos (nível municipal)
        let filters = [];
        if (department) filters.push(`c.DEP_NOM = '${department}'`);
        if (region) filters.push(`c.REG_NOM = '${region}'`);
        if (libdens) filters.push(`c.LIBDENS = '${libdens}'`);
        let whereClause = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";

        // População total da seleção
        const totalSelectionQuery = `
            SELECT SUM(d.total_population) 
            FROM EUROPE_DISTANCE d
            JOIN EUROPE_CITIES c ON d.INSEE_COM = c.INSEE_COM
            ${whereClause}
        `;
        const totalPopulationSelection = db.exec(totalSelectionQuery)[0].values[0][0] || 1; // evita divisão por 0

        // Bins de 500 m
        const bins = [];
        for (let i = 0; i < 10000; i += 500) {
            bins.push(`${i}-${i + 500}`);
        }

        const customXTicks = {
            "1500-2000": "1500-2000",
            "3500-4000": "3500-4000",
            "5500-6000": "5500-6000",
            "7500-8000": "7500-8000",
            "9500-10000": "9500-10000"
        };

        // Dados França (nível km²)
        const franceQuery = `
            SELECT 
                SUM(d.total_population) AS population, 
                CASE 
                    ${bins.map((range, i) => `WHEN d.${selectedEquipment} BETWEEN ${i * 500} AND ${(i + 1) * 500} THEN '${range}'`).join("\n")}
                    ELSE '10000m+'
                END AS distance_category
            FROM EUROPE_DISTANCE d
            GROUP BY distance_category
            ORDER BY distance_category;
        `;
        const franceData = db.exec(franceQuery)[0].values.reduce((acc, row) => {
            acc[row[1]] = (row[0] / totalPopulationFrance) * 100;
            return acc;
        }, {});

        // Dados seleção (nível km²)
        let selectionQuery = `
            SELECT 
                SUM(d.total_population) AS population, 
                CASE 
                    WHEN d.${selectedEquipment} BETWEEN 0 AND 500 THEN '0-500'
                    WHEN d.${selectedEquipment} BETWEEN 500 AND 1000 THEN '500-1000'
                    WHEN d.${selectedEquipment} BETWEEN 1000 AND 1500 THEN '1000-1500'
                    WHEN d.${selectedEquipment} BETWEEN 1500 AND 2000 THEN '1500-2000'
                    WHEN d.${selectedEquipment} BETWEEN 2000 AND 2500 THEN '2000-2500'
                    WHEN d.${selectedEquipment} BETWEEN 2500 AND 3000 THEN '2500-3000'
                    WHEN d.${selectedEquipment} BETWEEN 3000 AND 3500 THEN '3000-3500'
                    WHEN d.${selectedEquipment} BETWEEN 3500 AND 4000 THEN '3500-4000'
                    WHEN d.${selectedEquipment} BETWEEN 4000 AND 4500 THEN '4000-4500'
                    WHEN d.${selectedEquipment} BETWEEN 4500 AND 5000 THEN '4500-5000'
                    WHEN d.${selectedEquipment} BETWEEN 5000 AND 5500 THEN '5000-5500'
                    WHEN d.${selectedEquipment} BETWEEN 5500 AND 6000 THEN '5500-6000'
                    WHEN d.${selectedEquipment} BETWEEN 6000 AND 6500 THEN '6000-6500'
                    WHEN d.${selectedEquipment} BETWEEN 6500 AND 7000 THEN '6500-7000'
                    WHEN d.${selectedEquipment} BETWEEN 7000 AND 7500 THEN '7000-7500'
                    WHEN d.${selectedEquipment} BETWEEN 7500 AND 8000 THEN '7500-8000'
                    WHEN d.${selectedEquipment} BETWEEN 8000 AND 8500 THEN '8000-8500'
                    WHEN d.${selectedEquipment} BETWEEN 8500 AND 9000 THEN '8500-9000'
                    WHEN d.${selectedEquipment} BETWEEN 9000 AND 9500 THEN '9000-9500'
                    WHEN d.${selectedEquipment} BETWEEN 9500 AND 10000 THEN '9500-10000'
                    ELSE '10000m+'
                END AS distance_category
            FROM EUROPE_DISTANCE d
            JOIN EUROPE_CITIES c ON d.INSEE_COM = c.INSEE_COM
            ${whereClause}
            GROUP BY distance_category
            ORDER BY distance_category;
        `;
        const selectionData = db.exec(selectionQuery)[0].values.reduce((acc, row) => {
            acc[row[1]] = (row[0] / totalPopulationSelection) * 100;
            return acc;
        }, {});

        // Montagem final para o gráfico
        const categories = bins.concat(["10000m+"]);
        const francePercentages = categories.map(cat => (franceData[cat] || 0));
        const selectionPercentages = categories.map(cat => (selectionData[cat] || 0));

        const traceFrance = {
            x: categories.map(cat => customXTicks[cat] !== undefined ? customXTicks[cat] : cat),
            y: francePercentages,
            name: "France",
            type: "bar",
            marker: { color: "#08519c" },
            hovertemplate: "%{y:.1f}%"
        };

        const traceSelection = {
            x: categories.map(cat => customXTicks[cat] !== undefined ? customXTicks[cat] : cat),
            y: selectionPercentages,
            name: "Selection",
            type: "bar",
            marker: { color: "#bdd7e7" },
            hovertemplate: "%{y:.1f}%"
        };

        const layout = {
            margin: { l: 40, r: 20, t: 20, b: 40 },
            xaxis: { title: "Travel Distance (m)", tickvals: Object.values(customXTicks), ticktext: Object.values(customXTicks) },
            yaxis: { title: "Share of population", dtick: 10 },
            barmode: "group",
            width: 600,
            height: 400,
            hovermode: "x unified",
            showlegend: true,
            legend: { x: 1, y: 1, xanchor: "right", yanchor: "top" }
        };

        Plotly.newPlot(containerId, [traceFrance, traceSelection], layout, { displayModeBar: false });

        const end_2 = performance.now();
        console.log(`Mapa levou ${(end_2 - start_2).toFixed(2)} ms`);
    }

    


    function loadFigure2(db, department, region, libdens, selectedEquipment, containerId) {
        const start_3 = performance.now();
        // const totalPopulationFrance = db.exec("SELECT SUM(total_population) FROM EUROPE_DISTANCE;")[0].values[0][0];

        const order = [
            "Cities",
            "Dense towns",
            "Semi-dense towns",
            "Suburban areas",
            "Villages",
            "Dispersed rural areas",
            "Mostly unhabitated areas"
        ];

        // Montar filtros dinâmicos (nível municipal)
        let filters = [];
        if (department) filters.push(`c.DEP_NOM = '${department}'`);
        if (region) filters.push(`c.REG_NOM = '${region}'`);
        if (libdens) filters.push(`c.LIBDENS = '${libdens}'`);
        let whereClause = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";

        // Query usando dados de km² e agrupando por libdens
        let query = `
            SELECT 
                c.LIBDENS, 
                SUM(CASE WHEN d.${selectedEquipment} <= 1000 THEN d.total_population ELSE 0 END) AS "0-1000m",
                SUM(CASE WHEN d.${selectedEquipment} > 1000 AND d.${selectedEquipment} <= 2000 THEN d.total_population ELSE 0 END) AS "1000-2000m",
                SUM(CASE WHEN d.${selectedEquipment} > 2000 AND d.${selectedEquipment} <= 3000 THEN d.total_population ELSE 0 END) AS "2000-3000m",
                SUM(CASE WHEN d.${selectedEquipment} > 3000 AND d.${selectedEquipment} <= 5000 THEN d.total_population ELSE 0 END) AS "3000-5000m",
                SUM(CASE WHEN d.${selectedEquipment} > 5000 THEN d.total_population ELSE 0 END) AS "5000m+",
                SUM(d.total_population) AS total_population
            FROM EUROPE_DISTANCE d
            JOIN EUROPE_CITIES c ON d.INSEE_COM = c.INSEE_COM
            ${whereClause}
            GROUP BY c.LIBDENS
        `;

        const result = db.exec(query)[0]?.values || [];

        // Filtrar labels que existem no resultado e manter a ordem correta
        const labels = order.filter(label => result.some(row => row[0] === label));

        const categories = ["0-1000m", "1000-2000m", "2000-3000m", "3000-5000m", "5000m+"];

        // Calcular valores em percentual por categoria
        const values = categories.map((_, i) =>
            labels.map(label => {
                const row = result.find(r => r[0] === label);
                return row ? (row[i + 1] / row[6]) * 100 : 0;
            })
        );

        const customColors = ["#08519c", "#3182bd", "#6baed6", "#bdd7e7", "#eff3ff"];

        const traces = categories.map((category, i) => ({
            x: values[i],
            y: labels,
            name: category,
            type: "bar",
            orientation: "h",
            marker: { color: customColors[i] },
            width: 0.5
        }));

        const layout = {
            xaxis: { title: "Share of population", range: [0, 100], tickformat: ".1f%" },
            yaxis: { 
                categoryorder: "array", 
                categoryarray: order,
                automargin: true
            },
            legend: {
                x: -0.1, y: -0.2,
                xanchor: "left", yanchor: "top",
                orientation: "h",
                font: { size: 10 }
            },
            barmode: "stack",
            width: 600,
            height: 400,
            margin: { l: 40, r: 20, t: 20, b: 40 }
        };

        Plotly.newPlot(containerId, traces, layout, { displayModeBar: false });

        const end_3 = performance.now();
        console.log(`Mapa levou ${(end_3 - start_3).toFixed(2)} ms`);
    }

});















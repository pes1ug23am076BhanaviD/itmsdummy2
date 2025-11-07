import React, { useEffect, useState } from "react";
import { fetchMonitoring } from "../services/dashboardService";

export default function Monitoring() {
  const [monitoringData, setMonitoringData] = useState([]);

  useEffect(() => {
    fetchMonitoring().then(data => setMonitoringData(data.monitoring));
  }, []);

  return (
    <div>
      <h2>Monitoring</h2>
      <ul>
        {monitoringData.map((item, idx) => (
          <li key={idx}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

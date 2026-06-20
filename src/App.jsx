import { useEffect, useState } from 'react';
import * as signalR from '@microsoft/signalr';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import './App.css'; // Opcional, para estilos básicos

function App() {
  // Estado para almacenar la última lectura del UPS/Data Center
  const [telemetria, setTelemetria] = useState(null);
  const [conectado, setConectado] = useState(false);
  const [historial, setHistorial] = useState([]); // Para almacenar el historial de lecturas

  useEffect(() => {
    // 1. Configurar la conexión al Hub de C# utilizando tu puerto (5268)
    const nuevaConexion = new signalR.HubConnectionBuilder()
      .withUrl('http://localhost:5268/sensorHub') // Asegúrate de que la ruta coincida con Program.cs
      .withAutomaticReconnect() // Si se cae el internet, se reconecta solo
      .configureLogging(signalR.LogLevel.Information)
      .build();

    // 2. Escuchar el evento que configuramos en el Backend
    nuevaConexion.on('RecibirDatosSensor', (datos) => {
      console.log('Datos recibidos de Magutec-Hub:', datos);
      setTelemetria(datos); // Guardamos los datos en el estado
      
      // Formateamos la hora para el eje X del gráfico
      const horaFormateada = new Date(datos.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

      // Creamos un nuevo punto para la gráfica
      const nuevoPuntoGrafica = {
        hora: horaFormateada,
        voltaje: datos.voltajeEntrada,
        temperatura: datos.temperaturaAmbiente
      };

      // Guardamos el nuevo punto en el historial (limitando a las últimas 10 lecturas para no saturar la gráfica)
      setHistorial((prevHistorial) => {
        const nuevoHistorial = [...prevHistorial, nuevoPuntoGrafica];
        if (nuevoHistorial.length > 10) {
          nuevoHistorial.shift(); // Elimina el elemento más viejo
        }
        return nuevoHistorial;
      });
    });

    // 3. Iniciar la conexión WebSocket
    nuevaConexion
      .start()
      .then(() => {
        console.log('¡Conectado exitosamente a SignalR!');
        setConectado(true);
      })
      .catch((error) => console.error('Error al conectar a SignalR:', error));

    // 4. Limpieza al desmontar el componente (Previene fugas de memoria)
    return () => {
      nuevaConexion.off('RecibirDatosSensor');
      nuevaConexion.stop();
    };
  }, []);

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h2>Monitor de Infraestructura Crítica (Enfoque Magutec)</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <strong>Estado de la Conexión: </strong>
        <span style={{ color: conectado ? 'green' : 'red' }}>
          {conectado ? '● Conectado (Tiempo Real)' : '○ Desconectado'}
        </span>
      </div>

      {telemetria ? (
        // Contenedor principal centrado y más ancho (1000px) para estilo Dashboard profesional
        <div style={{ maxWidth: '1000px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          {/* BLOQUE 1: Fila de Tarjetas en Grid (Ocupa la parte superior) */}
          <div style={{ display: 'grid', gap: '15px', gridTemplateColumns: '1fr 1fr' }}>

            {/* Tarjeta Eléctrica (UPS) */}
            <div style={{ border: '1px solid #ccc', padding: '15px', borderRadius: '8px', backgroundColor: '#f9f9f9' }}>
              <h3>⚡ Continuidad Energética</h3>
              <p><strong>Dispositivo:</strong> {telemetria.deviceId}</p>
              <p><strong>Voltaje de Entrada:</strong> <span style={{fontSize: '1.2em', color: '#d32f2f'}}>{telemetria.voltajeEntrada} V</span></p>
              <p><strong>Carga del UPS:</strong> {telemetria.cargaPorcentaje}%</p>
              <p><strong>Estado de Batería:</strong> {telemetria.estadoBateria}</p>
            </div>

            {/* Tarjeta de Climatización (Site) */}
            <div style={{ border: '1px solid #ccc', padding: '15px', borderRadius: '8px', backgroundColor: '#f9f9f9' }}>
              <h3>❄️ Climatización (Site)</h3>
              <p><strong>Temperatura Ambiente:</strong> <span style={{fontSize: '1.2em', color: '#1976d2'}}>{telemetria.temperaturaAmbiente} °C</span></p>
              <p><strong>Humedad Relativa:</strong> {telemetria.humedadRelativa}%</p>
              <p><strong>Última actualización:</strong> {new Date(telemetria.timestamp).toLocaleTimeString()}</p>
            </div>

         </div> {/* <-- Aquí cierra el Grid de las tarjetas */}

          {/* BLOQUE 2: Sección de la Gráfica (Fuera del grid, toma el 100% del ancho del contenedor de 1000px) */}
          <div style={{ border: '1px solid #2e2e33', padding: '20px', borderRadius: '12px', backgroundColor: '#1a1a1e', boxShadow: '0 4px 6px rgba(0,0,0,0.3)' }}>
            <h3 style={{ color: '#e2e8f0', marginTop: 0, marginBottom: '20px' }}>📈 Historial de Telemetría Fluctuante (Últimas 10 lecturas)</h3>
            
            <div style={{ width: '100%', height: 350 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={historial}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2e2e33" />
                  <XAxis dataKey="hora" stroke="#94a3b8" />
                  <YAxis domain={['auto', 'auto']} stroke="#94a3b8" />
                  <Tooltip contentStyle={{ backgroundColor: '#1a1a1e', borderColor: '#2e2e33' }} />
                  {/* Línea para el Voltaje */}
                  <Line type="monotone" dataKey="voltaje" stroke="#f87171" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 8 }} isAnimationActive={false} />
                  {/* Línea para la Temperatura */}
                  <Line type="monotone" dataKey="temperatura" stroke="#60a5fa" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 8 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          </div> // <-- Cierre del contenedor principal

      )  : (
        <p>Esperando la primera lectura de telemetría...</p>
      )}
    </div>
  );
}

export default App;
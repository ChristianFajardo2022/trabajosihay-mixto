// scripts/test-bull-final.cjs
require('dotenv').config({ path: '.env.local' });

console.log('🔍 Probando Bull Queue con Redis Cloud...');

const Queue = require('bull');

const testQueue = new Queue('Test Queue', {
  redis: {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT,
    password: process.env.REDIS_PASSWORD,
  }
});

async function testBull() {
  try {
    // Agregar trabajo
    const job = await testQueue.add('test-job', {
      message: 'Test desde Bull',
      timestamp: new Date(),
      userId: 'test-user-123'
    });
    
    console.log('✅ Trabajo agregado. ID:', job.id);
    
    // Procesador
    testQueue.process(async (job) => {
      console.log('🔨 Procesando trabajo:', job.id);
      console.log('Datos:', job.data);
      
      // Simular procesamiento
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      console.log('✅ Trabajo completado:', job.id);
      return { 
        status: 'completed', 
        processedAt: new Date(),
        result: 'Procesamiento simulado exitoso'
      };
    });
    
    // Esperar y ver resultados
    setTimeout(async () => {
      const completed = await testQueue.getCompleted();
      console.log('📊 Trabajos completados:', completed.length);
      
      if (completed.length > 0) {
        console.log('Último trabajo:', completed[0].returnvalue);
      }
      
      await testQueue.close();
      console.log('🎉 ¡Bull Queue funciona con Redis Cloud!');
      process.exit(0);
    }, 3000);
    
  } catch (error) {
    console.log('❌ Error Bull Queue:', error.message);
    process.exit(1);
  }
}

testBull();

import { HealthMetric } from '@/types/health';

export async function exportToCSV(data: HealthMetric[], filename: string): Promise<void> {
  if (data.length === 0) {
    throw new Error('No data to export');
  }

  // Create header row
  const headers = ['Date', 'Time', 'Type', 'Value'];
  
  // Create rows for each data point
  const rows = data.map(item => {
    const date = new Date(item.timestamp);
    const dateString = date.toLocaleDateString();
    const timeString = date.toLocaleTimeString();
    
    let unit = '';
    switch (item.type) {
      case 'heart_rate':
        unit = 'bpm';
        break;
      case 'temperature':
        unit = '°C';
        break;
      default:
        unit = '';
    }
    
    return [
      dateString,
      timeString,
      item.type,
      `${item.value}${unit}`
    ];
  });
  
  // Combine header and rows
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.join(','))
  ].join('\n');
  
  // Create blob and download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  // Since we can't actually download in this web environment, we'll simulate it
  console.log(`CSV Export: ${filename}.csv generated with ${data.length} records`);
  console.log(`First few rows: ${csvContent.split('\n').slice(0, 3).join('\n')}...`);
  
  // In a real React Native app with Expo, we would use:
  // import * as FileSystem from 'expo-file-system';
  // import * as Sharing from 'expo-sharing';
  // 
  // const fileUri = FileSystem.documentDirectory + filename + '.csv';
  // await FileSystem.writeAsStringAsync(fileUri, csvContent);
  // await Sharing.shareAsync(fileUri);
  
  // For web simulation, create an invisible download link
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = `${filename}.csv`;
  
  // Append to document, trigger click, and clean up
  document.body.appendChild(a);
  a.click();
  
  // Clean up
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
  
  return Promise.resolve();
}

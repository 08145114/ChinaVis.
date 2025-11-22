// main.js - 主要的JavaScript代码

// 全局变量
let climateData = [];
let allCharts = [];

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    initializeApplication();
});

async function initializeApplication() {
    try {
        // 1. 加载数据
        await loadClimateData();

        // 2. 初始化所有图表
        initAllCharts();

        // 3. 设置交互功能
        setupInteractions();

        // 4. 初始化筛选器
        initFilters();

    } catch (error) {
        console.error('应用初始化失败:', error);
    }
}

// 加载气候数据
async function loadClimateData() {
    try {
        const response = await fetch('data/climate_data.json');
        climateData = await response.json();
        console.log('气候数据加载成功:', climateData.length, '条记录');
    } catch (error) {
        console.error('数据加载失败:', error);
        // 使用模拟数据作为备选
        climateData = getMockData();
    }
}

// 初始化所有图表
function initAllCharts() {
    const timelineChart = initTimelineChart();
    const typeChart = initTypeChart();
    const dynastyChart = initDynastyChart();

    allCharts = [timelineChart, typeChart, dynastyChart];
}

// 1. 时间轴趋势图
function initTimelineChart() {
    const chart = echarts.init(document.getElementById('timeline-chart'));

    // 处理时间轴数据
    const timelineData = climateData.map(item => {
        const year = extractYearFromData(item);
        const eventType = classifyEventType(item);
        return [year, item.dynasty, getEventSeverity(item), eventType, item];
    });

    const option = {
        title: {
            text: '北京历史气候事件时间轴 (1170-1900)',
            left: 'center',
            textStyle: { fontSize: 16, fontWeight: 'bold' }
        },
        tooltip: {
            trigger: 'item',
            formatter: function(params) {
                const data = params.data[4]; // 原始数据
                return `
                    <strong>${data.year}年 · ${data.dynasty}</strong><br/>
                    事件: ${getEventTypeChinese(params.data[3])}<br/>
                    描述: ${data.description.substring(0, 50)}...
                `;
            }
        },
        grid: {
            left: '3%',
            right: '4%',
            bottom: '3%',
            containLabel: true
        },
        xAxis: {
            type: 'value',
            name: '年份',
            min: 1150,
            max: 1920,
            axisLabel: {
                formatter: '{value}年'
            }
        },
        yAxis: {
            type: 'category',
            data: ['清', '明', '元', '金'],
            inverse: true,
            name: '朝代'
        },
        series: [{
            name: '气候事件',
            type: 'scatter',
            symbolSize: function(data) {
                return data[2] * 8 + 5; // 根据严重程度调整大小
            },
            data: timelineData,
            itemStyle: {
                color: function(params) {
                    const colors = {
                        'snow': '#5470c6',      // 蓝色 - 雪
                        'rain': '#91cc75',      // 绿色 - 雨
                        'sandstorm': '#fac858', // 黄色 - 沙尘
                        'cold': '#ee6666',      // 红色 - 寒冷
                        'default': '#73c0de'    // 默认蓝色
                    };
                    return colors[params.data[3]] || colors['default'];
                }
            },
            emphasis: {
                focus: 'series',
                itemStyle: {
                    shadowBlur: 10,
                    shadowColor: 'rgba(0, 0, 0, 0.5)'
                }
            }
        }]
    };

    chart.setOption(option);

    // 添加点击事件
    chart.on('click', function(params) {
        showEventDetails(params.data[4]);
    });

    return chart;
}

// 2. 气候类型分布图
function initTypeChart() {
    const chart = echarts.init(document.getElementById('type-chart'));

    // 统计各类气候事件数量
    const typeStats = countEventTypes();

    const option = {
        title: {
            text: '气候事件类型分布',
            left: 'center',
            textStyle: { fontSize: 14 }
        },
        tooltip: {
            trigger: 'item',
            formatter: '{a} <br/>{b}: {c}次 ({d}%)'
        },
        legend: {
            orient: 'vertical',
            left: 'left',
            top: 'center'
        },
        series: [{
            name: '气候类型',
            type: 'pie',
            radius: ['40%', '70%'],
            center: ['60%', '50%'],
            data: [
                { value: typeStats.snow, name: '降雪', itemStyle: { color: '#5470c6' } },
                { value: typeStats.rain, name: '降雨', itemStyle: { color: '#91cc75' } },
                { value: typeStats.sandstorm, name: '沙尘暴', itemStyle: { color: '#fac858' } },
                { value: typeStats.cold, name: '严寒', itemStyle: { color: '#ee6666' } }
            ],
            emphasis: {
                itemStyle: {
                    shadowBlur: 10,
                    shadowOffsetX: 0,
                    shadowColor: 'rgba(0, 0, 0, 0.5)'
                }
            },
            label: {
                formatter: '{b}: {c}次 ({d}%)'
            }
        }]
    };

    chart.setOption(option);

    // 饼图点击事件
    chart.on('click', function(params) {
        filterByEventType(params.name);
    });

    return chart;
}

// 3. 朝代对比图
function initDynastyChart() {
    const chart = echarts.init(document.getElementById('dynasty-chart'));

    const dynastyStats = countDynastyEvents();

    const option = {
        title: {
            text: '各朝代气候事件数量对比',
            left: 'center',
            textStyle: { fontSize: 14 }
        },
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'shadow' }
        },
        xAxis: {
            type: 'category',
            data: ['金', '元', '明', '清'],
            axisLabel: {
                fontSize: 12
            }
        },
        yAxis: {
            type: 'value',
            name: '事件数量'
        },
        series: [{
            name: '气候事件',
            type: 'bar',
            data: [
                { value: dynastyStats.jin, name: '金', itemStyle: { color: '#5470c6' } },
                { value: dynastyStats.yuan, name: '元', itemStyle: { color: '#91cc75' } },
                { value: dynastyStats.ming, name: '明', itemStyle: { color: '#fac858' } },
                { value: dynastyStats.qing, name: '清', itemStyle: { color: '#ee6666' } }
            ],
            label: {
                show: true,
                position: 'top'
            },
            itemStyle: {
                borderRadius: [4, 4, 0, 0]
            }
        }]
    };

    chart.setOption(option);

    // 柱状图点击事件
    chart.on('click', function(params) {
        filterByDynasty(params.name);
    });

    return chart;
}

// 设置交互功能
function setupInteractions() {
    // 窗口大小改变时重绘图表
    window.addEventListener('resize', function() {
        allCharts.forEach(chart => {
            if (chart && !chart.isDisposed()) {
                chart.resize();
            }
        });
    });
}

// 初始化筛选器
function initFilters() {
    initTimeFilter();
    initEventTypeFilter();
}

// 时间筛选器
function initTimeFilter() {
    const timeSlider = document.getElementById('time-slider');
    if (timeSlider) {
        // 这里可以添加noUiSlider或其他滑动组件的初始化代码
        console.log('初始化时间筛选器');
    }
}

// 事件类型筛选器
function initEventTypeFilter() {
    const typeFilter = document.getElementById('event-type-filter');
    if (typeFilter) {
        typeFilter.addEventListener('change', function(e) {
            filterByEventType(e.target.value);
        });
    }
}

// 工具函数

// 从数据中提取年份
function extractYearFromData(item) {
    if (item.year) return parseInt(item.year);
    // 从描述中提取年份的逻辑
    const yearMatch = item.description.match(/\d{4}年/);
    return yearMatch ? parseInt(yearMatch[0]) : 1500; // 默认值
}

// 分类事件类型
function classifyEventType(item) {
    const desc = item.description + item.extreme_weather;
    if (desc.includes('雪')) return 'snow';
    if (desc.includes('雨') || desc.includes('暴雨')) return 'rain';
    if (desc.includes('沙尘') || desc.includes('风沙')) return 'sandstorm';
    if (desc.includes('寒') || desc.includes('冷')) return 'cold';
    return 'default';
}

// 获取事件严重程度 (1-3)
function getEventSeverity(item) {
    const desc = item.description + item.extreme_weather;
    if (desc.includes('大') || desc.includes('严重') || desc.includes('极端')) return 3;
    if (desc.includes('连') || desc.includes('多')) return 2;
    return 1;
}

// 获取事件类型中文名
function getEventTypeChinese(type) {
    const map = {
        'snow': '降雪',
        'rain': '降雨',
        'sandstorm': '沙尘暴',
        'cold': '严寒',
        'default': '其他'
    };
    return map[type] || '其他';
}

// 统计事件类型
function countEventTypes() {
    const stats = { snow: 0, rain: 0, sandstorm: 0, cold: 0 };
    climateData.forEach(item => {
        const type = classifyEventType(item);
        if (stats[type] !== undefined) {
            stats[type]++;
        }
    });
    return stats;
}

// 统计朝代事件
function countDynastyEvents() {
    const stats = { jin: 0, yuan: 0, ming: 0, qing: 0 };
    climateData.forEach(item => {
        if (stats[item.dynasty]) {
            stats[item.dynasty]++;
        }
    });
    return stats;
}

// 显示事件详情
function showEventDetails(eventData) {
    const detailPanel = document.getElementById('event-details');
    if (!detailPanel) return;

    detailPanel.innerHTML = `
        <div class="event-detail-content">
            <h4>${eventData.dynasty}朝代 · ${eventData.year || '未知年份'}</h4>
            <div class="detail-section">
                <strong>📝 气候描述：</strong>
                <p>${eventData.description}</p>
            </div>
            ${eventData.precipitation ? `
            <div class="detail-section">
                <strong>💧 降水量：</strong>
                <span>${eventData.precipitation}</span>
            </div>
            ` : ''}
            ${eventData.season ? `
            <div class="detail-section">
                <strong>📅 发生季节：</strong>
                <span>${eventData.season}</span>
            </div>
            ` : ''}
            ${eventData.temperature ? `
            <div class="detail-section">
                <strong>🌡️ 温度状况：</strong>
                <span>${eventData.temperature}</span>
            </div>
            ` : ''}
            ${eventData.extreme_weather ? `
            <div class="detail-section">
                <strong>⚠️ 极端天气：</strong>
                <p>${eventData.extreme_weather}</p>
            </div>
            ` : ''}
            ${eventData.source ? `
            <div class="detail-section">
                <strong>📚 出处：</strong>
                <span class="source">${eventData.source}</span>
            </div>
            ` : ''}
        </div>
    `;

    // 滚动到详情面板
    detailPanel.scrollIntoView({ behavior: 'smooth' });
}

// 筛选函数
function filterByEventType(eventType) {
    console.log('按事件类型筛选:', eventType);
    // 实现筛选逻辑
}

function filterByDynasty(dynasty) {
    console.log('按朝代筛选:', dynasty);
    // 实现筛选逻辑
}

function filterByTimeRange(startYear, endYear) {
    console.log('按时间范围筛选:', startYear, '-', endYear);
    // 实现筛选逻辑
}

// 模拟数据（备用）
function getMockData() {
    return [
        {
            dynasty: '金',
            year: '1170',
            description: '金世宗大定十年九月初六日，金中都降雪纷纷...',
            precipitation: '苦寒不似东篱下，雪满西山把菊看',
            season: '九月初六日',
            temperature: '冷',
            extreme_weather: '罕见降雪现象',
            source: '吴建雍等.北京城市发展史...'
        }
        // 更多模拟数据...
    ];
}

// 导出到全局作用域（如果需要）
window.climateApp = {
    refreshCharts: function() {
        allCharts.forEach(chart => chart.resize());
    },
    getData: function() {
        return climateData;
    }
};
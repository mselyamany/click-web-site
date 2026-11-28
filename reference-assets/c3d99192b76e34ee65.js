(function() {
    const checkInterval = 30000; 
    let isBlocked = false;      
    let intervalId = null;      

    async function checkServiceStatus() {
        if (isBlocked || document.visibilityState !== 'visible') return;

        try {
            const cacheBuster = new Date().getTime();
            const response = await fetch(`/api/service-status?_=${cacheBuster}`, {
                method: 'GET',
                headers: {
                    'Cache-Control': 'no-cache',
                    'Pragma': 'no-cache'
                }
            });

            if (response.status === 403) {
                isBlocked = true;
                clearInterval(intervalId); 
                window.location.reload();  
                return; 
            }

            if (response.ok) {
                const data = await response.json();
                if (data.available === false) {
                    isBlocked = true;
                    clearInterval(intervalId); 
                    window.location.reload();  
                }
            }
        } catch (error) {}
    }

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === 'visible' && !isBlocked) {
            checkServiceStatus();
        }
    });

    intervalId = setInterval(checkServiceStatus, checkInterval);
    setTimeout(checkServiceStatus, 1500); 
})();
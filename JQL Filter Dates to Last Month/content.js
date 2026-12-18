(() => {
    /**
     * Returns:
     * {
     *   startDate: "YYYY-MM-DD",
     *   endDate: "YYYY-MM-DD"
     * }
     */
    function getPreviousMonthDates() {
        const now = new Date();

        const firstDayCurrentMonth = new Date(
            now.getFullYear(),
            now.getMonth(),
            1
        );

        const lastDayPreviousMonth = new Date(
            firstDayCurrentMonth.getTime() - 1
        );

        const firstDayPreviousMonth = new Date(
            lastDayPreviousMonth.getFullYear(),
            lastDayPreviousMonth.getMonth(),
            1
        );

        const formatDate = (date) => {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, "0");
            const day = String(date.getDate()).padStart(2, "0");

            return `${year}-${month}-${day}`;
        };

        return {
            startDate: formatDate(firstDayPreviousMonth),
            endDate: formatDate(lastDayPreviousMonth)
        };
    }

    /**
     * Walks the DOM around each created field and updates
     * only the associated date.
     */
    function updateCreatedDates(editor, startDate, endDate) {
        const fields = editor.querySelectorAll(
            'span[data-token-type="field"]'
        );

        let replacements = 0;

        fields.forEach((field) => {
            const fieldName = field.textContent.trim().toLowerCase();

            if (fieldName !== "created") {
                return;
            }

            let currentNode = field.nextSibling;

            while (currentNode) {
                //
                // Find the operator associated with THIS created field
                //
                if (
                    currentNode.nodeType === Node.ELEMENT_NODE &&
                    currentNode.dataset?.tokenType === "operator"
                ) {
                    const operator = currentNode.textContent.trim();

                    let replacementDate = null;

                    if (operator === ">=") {
                        replacementDate = startDate;
                    } else if (operator === "<=") {
                        replacementDate = endDate;
                    } else {
                        break;
                    }

                    //
                    // Find the date immediately following this operator
                    //
                    let dateNode = currentNode.nextSibling;

                    while (dateNode) {
                        if (
                            dateNode.nodeType === Node.TEXT_NODE &&
                            /"\d{4}-\d{2}-\d{2}"/.test(dateNode.nodeValue)
                        ) {
                            dateNode.nodeValue = dateNode.nodeValue.replace(
                                /"\d{4}-\d{2}-\d{2}"/,
                                `"${replacementDate}"`
                            );

                            replacements++;
                            break;
                        }

                        //
                        // Stop if we reached another token before
                        // finding a date
                        //
                        if (
                            dateNode.nodeType === Node.ELEMENT_NODE &&
                            dateNode.dataset?.tokenType
                        ) {
                            break;
                        }

                        dateNode = dateNode.nextSibling;
                    }

                    break;
                }

                //
                // Stop if we hit another field first
                //
                if (
                    currentNode.nodeType === Node.ELEMENT_NODE &&
                    currentNode.dataset?.tokenType === "field"
                ) {
                    break;
                }

                currentNode = currentNode.nextSibling;
            }
        });

        return replacements;
    }

    const { startDate, endDate } = getPreviousMonthDates();

    let totalReplacements = 0;

    //
    // Process ALL JQL editors found on the page
    //
    const editors = document.querySelectorAll(
        '[contenteditable="true"].ProseMirror'
    );

    if (!editors.length) {
        console.warn(
            "JQL Created Date Replacer: No ProseMirror editors found."
        );
        return;
    }

    editors.forEach((editor) => {
        const replacements = updateCreatedDates(
            editor,
            startDate,
            endDate
        );

        totalReplacements += replacements;

        if (replacements > 0) {
            //
            // Notify Atlassian/React/ProseMirror
            //
            editor.dispatchEvent(
                new InputEvent("input", {
                    bubbles: true,
                    cancelable: true,
                    inputType: "insertText",
                    data: null
                })
            );

            editor.dispatchEvent(
                new Event("change", {
                    bubbles: true
                })
            );

            editor.dispatchEvent(
                new Event("blur", {
                    bubbles: true
                })
            );
        }
    });

    console.log(
        `JQL Created Date Replacer: Updated ${totalReplacements} date(s). Previous month range: ${startDate} -> ${endDate}`
    );

    setTimeout(() => {
        const searchButton = document.querySelector(
            '[data-testid="jql-editor-search"]'
        );
    
        if (searchButton) {
            searchButton.click();
        
            console.log(
                "JQL Created Date Replacer: Search executed."
            );
        }
    }, 250);

    /**
     * Switch Jira from JQL mode back to Basic mode
     * after the search has been executed.
     */
    function switchToBasicMode() {
        const maxAttempts = 20;
        const retryInterval = 500;
        let attempts = 0;

        const interval = setInterval(() => {
            attempts++;

            // Find the Basic mode button
            const basicButton = Array.from(
                document.querySelectorAll("button, a")
            ).find((element) => {
                const text = element.textContent.trim().toLowerCase();

                return (
                    text === "basic" ||
                    text === "switch to basic"
                );
            });

            if (basicButton && !basicButton.disabled) {
                clearInterval(interval);

                basicButton.click();

                console.log(
                    "JQL Created Date Replacer: Switched back to Basic mode."
                );

                return;
            }

            if (attempts >= maxAttempts) {
                clearInterval(interval);

                console.warn(
                    "JQL Created Date Replacer: Unable to locate Basic mode button."
                );
            }
        }, retryInterval);
    }
    
    /**
     * Allow Jira time to process the search
     * before switching back to Basic mode.
     */
    setTimeout(() => {
        switchToBasicMode();
    }, 1500);
    
})();
package org.yearup.controllers;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@CrossOrigin
public class EventsController {

    private final org.yearup.service.StoreEvents events;

    public EventsController(org.yearup.service.StoreEvents events) {
        this.events = events;
    }

    @GetMapping(value = "/events", produces = "text/event-stream")
    public SseEmitter events() {
        return events.subscribe();
    }
}

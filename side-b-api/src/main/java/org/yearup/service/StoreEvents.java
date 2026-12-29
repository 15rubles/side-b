package org.yearup.service;

import java.io.IOException;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Service
public class StoreEvents {

    private record Change() {}

    private final Set<SseEmitter> clients = ConcurrentHashMap.newKeySet();
    private final ApplicationEventPublisher publisher;

    public StoreEvents(ApplicationEventPublisher publisher) {
        this.publisher = publisher;
    }

    public SseEmitter subscribe() {
        var emitter = new SseEmitter(1_800_000L);
        clients.add(emitter);
        emitter.onCompletion(() -> clients.remove(emitter));
        emitter.onTimeout(emitter::complete);
        emitter.onError(error -> clients.remove(emitter));
        send(emitter, "connected");
        return emitter;
    }

    public void changed() {
        publisher.publishEvent(new Change());
    }

    @TransactionalEventListener
    public void publish(Change event) {
        clients.forEach(emitter -> send(emitter, "refresh"));
    }

    private void send(SseEmitter emitter, String message) {
        try {
            emitter.send(message);
        } catch (IOException | IllegalStateException closed) {
            clients.remove(emitter);
        }
    }
}
